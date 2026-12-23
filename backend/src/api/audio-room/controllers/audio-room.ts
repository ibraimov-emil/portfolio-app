/**
 * audio-room controller
 *
 * Custom create/findOne to support:
 *  - password hashing for private rooms (never returned to clients)
 *  - unique slug generation
 *  - looking a room up by documentId or slug (the room URL uses the slug)
 */

import { factories } from '@strapi/strapi';
import crypto from 'crypto';

const TRANSLIT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh',
  з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o',
  п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts',
  ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

function slugify(input: string): string {
  const base = input
    .trim()
    .toLowerCase()
    .split('')
    .map((ch) => TRANSLIT[ch] ?? ch)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  return base || `room-${Math.random().toString(36).slice(2, 8)}`;
}

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function clampInt(value: any, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

const ROOM_POPULATE = {
  currentTrack: { populate: ['audioFile', 'cover'] },
};

export default factories.createCoreController('api::audio-room.audio-room' as any, ({ strapi }) => {
  const s = strapi as any;

  return {
    async find(ctx: any) {
      const filters =
        ctx.query?.filters && typeof ctx.query.filters === 'object'
          ? { ...ctx.query.filters }
          : {};

      ctx.query = {
        ...ctx.query,
        filters: { ...filters, isPublic: true },
        populate: ROOM_POPULATE,
      };

      const { data, meta } = await super.find(ctx);

      const sanitized = (Array.isArray(data) ? data : []).map((room: any) => {
        const { passwordHash, ...rest } = room;
        return rest;
      });

      return { data: sanitized, meta };
    },

    async findOne(ctx: any) {
      const { id } = ctx.params;
      const roomId = String(id || '').trim();

      if (!roomId) {
        return ctx.notFound('Room not found');
      }

      const or: Array<Record<string, unknown>> = [
        { documentId: roomId },
        { slug: roomId },
      ];
      if (/^\d+$/.test(roomId)) {
        or.push({ id: Number(roomId) });
      }

      const rooms: any[] = await s.entityService.findMany('api::audio-room.audio-room', {
        filters: { $or: or },
        populate: ROOM_POPULATE,
        limit: 1,
      });

      if (!rooms.length) {
        return ctx.notFound('Room not found');
      }

      const { passwordHash, ...room } = rooms[0];
      ctx.body = { data: room };
    },

    async create(ctx: any) {
      const body: any = ctx.request.body ?? {};
      let input: any = body?.data ?? body;

      if (typeof input === 'string') {
        try {
          input = JSON.parse(input);
        } catch {
          return ctx.badRequest('Invalid request body');
        }
      }

      const name = String(input?.name ?? '').trim().slice(0, 60);
      if (name.length < 3) {
        return ctx.badRequest('Room name must be at least 3 characters long');
      }

      const description = input?.description
        ? String(input.description).trim().slice(0, 500)
        : null;
      const isPublic = input?.isPublic !== false;
      const password = typeof input?.password === 'string' ? input.password : '';
      const maxUsers = clampInt(input?.maxUsers, 2, 200, 50);

      if (!isPublic && !password.trim()) {
        return ctx.badRequest('Password is required for private rooms');
      }

      const defaultSettings = {
        allowChat: true,
        allowTrackVote: false,
        requireAuth: false,
      };
      const settings = {
        ...defaultSettings,
        ...(input?.settings && typeof input.settings === 'object' ? input.settings : {}),
      };

      // Generate a unique slug.
      const baseSlug = slugify(name);
      let slug = baseSlug;
      let suffix = 2;
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const existing = await strapi.db.query('api::audio-room.audio-room' as any).findOne({
          where: { slug },
          select: ['id'],
        });
        if (!existing) break;
        slug = `${baseSlug}-${suffix++}`;
        if (suffix > 1000) {
          slug = `${baseSlug}-${Math.random().toString(36).slice(2, 7)}`;
          break;
        }
      }

      const user = ctx.state.user;
      const data: Record<string, any> = {
        name,
        slug,
        description,
        isPublic,
        passwordHash: !isPublic && password ? hashPassword(password) : null,
        maxUsers,
        settings,
        currentPosition: 0,
        isPlaying: false,
      };

      if (user?.id) {
        data.host = user.id;
      }

      const room: any = await s.entityService.create('api::audio-room.audio-room', {
        data,
        populate: ROOM_POPULATE,
      });

      const { passwordHash, ...sanitized } = room;
      ctx.status = 201;
      ctx.body = { data: sanitized };
    },
  };
});
