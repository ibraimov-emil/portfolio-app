/**
 * audio-track controller
 *
 * Custom create accepts multipart/form-data with an `audioFile` file field and
 * a JSON `data` field (title, artist, album, duration, waveformData). The file
 * is stored through Strapi's upload plugin and linked to the new track.
 */

import { factories } from '@strapi/strapi';

const ALLOWED_MIME = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/webm',
  'audio/aac',
  'audio/flac',
  'audio/x-flac',
]);

const MAX_FILE_SIZE = 50 * 1024 * 1024;

function parseBodyData(body: any): any {
  let raw = body?.data ?? body;
  if (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw);
    } catch {
      raw = {};
    }
  }
  return raw && typeof raw === 'object' ? raw : {};
}

const MIME_BY_EXT: Record<string, string> = {
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  webm: 'audio/webm',
  aac: 'audio/aac',
  flac: 'audio/flac',
};

function resolveMime(rawMime: unknown, filename: string): string {
  const declared = String(rawMime || '').toLowerCase();
  if (declared.startsWith('audio/') && declared !== 'audio/*') return declared;
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  return MIME_BY_EXT[ext] || declared || 'audio/mpeg';
}

function clampText(value: any, max: number): string | undefined {
  if (value === undefined || value === null) return undefined;
  const str = String(value).trim();
  if (!str) return undefined;
  return str.slice(0, max);
}

export default factories.createCoreController('api::audio-track.audio-track' as any, ({ strapi }) => {
  const s = strapi as any;

  return {
    async find(ctx: any) {
      const incoming = ctx.query?.populate;
      const populate =
        incoming && typeof incoming === 'object' && !Array.isArray(incoming)
          ? incoming
          : {};

      ctx.query = {
        ...ctx.query,
        populate: {
          ...populate,
          audioFile: true,
          cover: true,
        },
      };

      return super.find(ctx);
    },

    async findOne(ctx: any) {
      ctx.query = {
        ...ctx.query,
        populate: {
          audioFile: true,
          cover: true,
        },
      };

      return super.findOne(ctx);
    },

    async create(ctx: any) {
      const input = parseBodyData(ctx.request.body);
      const files: any = (ctx.request as any).files ?? {};

      const fileEntry =
        files.audioFile ??
        files.files ??
        files['files.audioFile'] ??
        files.file ??
        Object.values(files)[0];
      const file = Array.isArray(fileEntry) ? fileEntry[0] : fileEntry;

      if (!file || !(file.filepath || file.path)) {
        return ctx.badRequest('Audio file is required');
      }

      const originalFilename: string =
        file.originalFilename || file.name || 'track.mp3';
      const mime: string = resolveMime(file.mimetype || file.type, originalFilename);
      const size = Number(file.size) || 0;

      if (!ALLOWED_MIME.has(mime) && !mime.startsWith('audio/')) {
        return ctx.badRequest('Unsupported audio format');
      }
      if (size > MAX_FILE_SIZE) {
        return ctx.badRequest('Audio file is too large (max 50 MB)');
      }

      const title =
        clampText(input.title, 200) ||
        clampText(originalFilename.replace(/\.[^/.]+$/, ''), 200) ||
        'Untitled track';
      const artist = clampText(input.artist, 200);
      const album = clampText(input.album, 200);
      const duration = Number(input.duration);
      const waveformData =
        input.waveformData && typeof input.waveformData === 'object'
          ? input.waveformData
          : null;

      let uploaded: any;
      try {
        const uploadService = strapi.plugin('upload').service('upload') as any;
        const uploadedFiles = await uploadService.upload(
          {
            data: {
              fileInfo: {
                name: originalFilename,
                alternativeText: title,
                caption: artist || undefined,
              },
            },
            files: {
              filepath: file.filepath || file.path,
              originalFilename,
              name: originalFilename,
              mimetype: mime || 'audio/mpeg',
              type: mime || 'audio/mpeg',
              size,
            },
          },
          ctx.state.user ? { user: ctx.state.user } : {},
        );
        uploaded = Array.isArray(uploadedFiles) ? uploadedFiles[0] : uploadedFiles;
      } catch (err) {
        strapi.log.error(`Audio upload failed: ${err}`);
        return ctx.badRequest('Failed to store audio file');
      }

      if (!uploaded?.id) {
        return ctx.badRequest('Failed to store audio file');
      }

      try {
        const data: Record<string, any> = {
          title,
          artist,
          album,
          duration: Number.isFinite(duration) && duration > 0 ? duration : 0,
          audioFile: uploaded.id,
          waveformData,
          source: 'user_upload',
          mimeType: mime || uploaded.mime || 'audio/mpeg',
          size: size || uploaded.sizeInBytes || undefined,
        };

        if (ctx.state.user?.id) {
          data.uploadedBy = ctx.state.user.id;
        }

        const track: any = await s.entityService.create('api::audio-track.audio-track', {
          data,
          populate: ['audioFile', 'cover'],
        });

        ctx.status = 201;
        ctx.body = { data: track };
      } catch (err) {
        strapi.log.error(`Failed to create audio track: ${err}`);
        // Best effort cleanup so failed tracks do not leave orphan files.
        try {
          await (strapi.plugin('upload').service('upload') as any).remove(uploaded);
        } catch {
          // ignore cleanup errors
        }
        return ctx.badRequest('Failed to create track');
      }
    },

    async delete(ctx: any) {
      const user = ctx.state.user;
      if (!user?.id) {
        return ctx.unauthorized('Sign in to delete tracks');
      }

      const { id } = ctx.params;
      const candidates: Array<Record<string, unknown>> = [{ documentId: String(id) }];
      if (/^\d+$/.test(String(id))) candidates.push({ id: Number(id) });

      const tracks: any[] = await s.entityService.findMany('api::audio-track.audio-track', {
        filters: { $or: candidates },
        populate: ['uploadedBy'],
        limit: 1,
      });

      if (!tracks.length) {
        return ctx.notFound('Track not found');
      }

      const track = tracks[0];
      const ownerId = track.uploadedBy?.id;
      if (!ownerId || String(ownerId) !== String(user.id)) {
        return ctx.forbidden('You can only delete tracks you uploaded');
      }

      await s.entityService.delete('api::audio-track.audio-track', track.id);
      ctx.body = { data: { id: track.id, documentId: track.documentId } };
    },
  };
});
