'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MiniWaveform } from './waveform';
import { Music, Upload, X, Play, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { validateAudioFileClient } from '@/lib/audio-validation';
import { formatDuration, formatFileSize, getMediaUrl } from '@/lib/audio-utils';
import type { AudioTrack } from '@/types/audio';

const ACCEPT_ATTR = '.mp3,.ogg,.wav,.m4a,.mp4,.webm,.aac,.flac,audio/*';

/**
 * Track ids come from two sources: REST (numeric `id`) and the socket server
 * (`id` stringified). Compare both ids and documentIds so the current track is
 * highlighted regardless of origin.
 */
function isSameTrack(a: AudioTrack | null, b: AudioTrack): boolean {
  if (!a) return false;
  if (a.documentId && b.documentId) return a.documentId === b.documentId;
  return String(a.id) === String(b.id);
}

interface TrackSelectorProps {
  tracks: AudioTrack[];
  currentTrack: AudioTrack | null;
  isHost: boolean;
  isLoading: boolean;
  onLoadTrack: (trackId: string) => void;
  onUploadTrack: (
    file: File,
    metadata: { title: string; artist?: string; album?: string },
  ) => Promise<void>;
  onDeleteTrack?: (trackId: string) => void;
  className?: string;
}

export function TrackSelector({
  tracks,
  currentTrack,
  isHost,
  isLoading,
  onLoadTrack,
  onUploadTrack,
  onDeleteTrack,
  className,
}: TrackSelectorProps) {
  const t = useTranslations('audioTogether');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'library' | 'uploads'>('library');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [uploadMetadata, setUploadMetadata] = useState({ title: '', artist: '', album: '' });
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [isDragActive, setIsDragActive] = useState(false);
  const [validating, setValidating] = useState(false);

  const handleSelectFile = useCallback(async (file: File | undefined | null) => {
    if (!file) return;
    setUploadError('');
    setValidating(true);
    try {
      const validation = await validateAudioFileClient(file);
      if (!validation.valid) {
        setUploadError(validation.error || t('invalidFile'));
        return;
      }
      setUploadFile(file);
      setUploadMetadata({
        title: file.name.replace(/\.[^/.]+$/, ''),
        artist: '',
        album: '',
      });
      setShowUploadForm(true);
      setActiveTab('uploads');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : t('invalidFile'));
    } finally {
      setValidating(false);
    }
  }, [t]);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragActive(false);
      const file = e.dataTransfer.files?.[0];
      void handleSelectFile(file);
    },
    [handleSelectFile],
  );

  const handleUpload = async () => {
    if (!uploadFile) return;

    setUploading(true);
    setUploadProgress(0);
    setUploadError('');

    // Upload progress is not exposed by fetch; advance a soft indicator
    // while the request is in flight and complete it on success.
    const progressInterval = setInterval(() => {
      setUploadProgress((prev) => Math.min(prev + 8, 90));
    }, 250);

    try {
      await onUploadTrack(uploadFile, {
        title: uploadMetadata.title.trim(),
        artist: uploadMetadata.artist.trim() || undefined,
        album: uploadMetadata.album.trim() || undefined,
      });
      setUploadProgress(100);
      setUploadFile(null);
      setUploadMetadata({ title: '', artist: '', album: '' });
      setShowUploadForm(false);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : t('uploadFailed'));
    } finally {
      clearInterval(progressInterval);
      setUploading(false);
    }
  };

  const handleDelete = async (trackId: string) => {
    if (!onDeleteTrack) return;
    if (typeof window !== 'undefined' && !window.confirm(t('confirmDeleteTrack'))) return;
    try {
      await onDeleteTrack(trackId);
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const libraryTracks = useMemo(
    () => tracks.filter((track) => (track.source ?? 'library') === 'library'),
    [tracks],
  );
  const uploadTracks = useMemo(
    () => tracks.filter((track) => track.source === 'user_upload'),
    [tracks],
  );

  const filterTracks = useCallback(
    (list: AudioTrack[]) => {
      const query = searchQuery.trim().toLowerCase();
      if (!query) return list;
      return list.filter(
        (track) =>
          track.title.toLowerCase().includes(query) ||
          track.artist?.toLowerCase().includes(query) ||
          track.album?.toLowerCase().includes(query),
      );
    },
    [searchQuery],
  );

  const filteredLibrary = filterTracks(libraryTracks);
  const filteredUploads = filterTracks(uploadTracks);

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className={cn('flex h-full flex-col overflow-hidden rounded-xl border bg-card', className)}>
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPT_ATTR}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          void handleSelectFile(file);
          e.target.value = '';
        }}
      />

      {/* Header */}
      <div className="border-b p-3">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="font-medium">{t('tracks')}</h3>
          {isHost && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setActiveTab('uploads');
                if (uploadFile) setShowUploadForm(true);
                else openFilePicker();
              }}
              className="gap-1"
            >
              <Upload className="h-4 w-4" />
              {t('uploadTrack')}
            </Button>
          )}
        </div>

        <div className="relative">
          <Input
            aria-label={t('searchTracks')}
            placeholder={t('searchTracks')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-3"
          />
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as 'library' | 'uploads')}
        className="flex min-h-0 flex-1 flex-col"
      >
        <TabsList className="mx-3 mt-3 grid grid-cols-2">
          <TabsTrigger value="library">
            <Music className="mr-1 h-4 w-4" />
            {t('library')} ({libraryTracks.length})
          </TabsTrigger>
          <TabsTrigger value="uploads">
            <Upload className="mr-1 h-4 w-4" />
            {t('myUploads')} ({uploadTracks.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="library" className="mt-2 min-h-0 flex-1 overflow-hidden p-3 pt-0">
          <ScrollArea className="h-full max-h-[420px]">
            <div className="space-y-1 pr-2">
              {isLoading && libraryTracks.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  {t('loading')}
                </div>
              ) : filteredLibrary.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground">
                  <Music className="mx-auto mb-2 h-10 w-10 opacity-40" />
                  <p className="text-sm">{t('noTracks')}</p>
                </div>
              ) : (
                filteredLibrary.map((track) => {
                  const trackKey = track.documentId || String(track.id);
                  return (
                    <TrackItem
                      key={trackKey}
                      track={track}
                      isCurrent={isSameTrack(currentTrack, track)}
                      canSelect={isHost}
                      onSelect={() => onLoadTrack(trackKey)}
                    />
                  );
                })
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        <TabsContent
          value="uploads"
          className="mt-2 flex min-h-0 flex-1 flex-col gap-2 overflow-hidden p-3 pt-0"
        >
          {showUploadForm && uploadFile && (
            <UploadForm
              file={uploadFile}
              metadata={uploadMetadata}
              setMetadata={setUploadMetadata}
              onCancel={() => {
                setShowUploadForm(false);
                setUploadFile(null);
                setUploadError('');
              }}
              onUpload={handleUpload}
              uploading={uploading}
              progress={uploadProgress}
              error={uploadError}
            />
          )}

          <ScrollArea className="min-h-0 flex-1">
            <div className="space-y-1 pr-2">
              {filteredUploads.length === 0 && !showUploadForm ? (
                <div className="py-6 text-center text-muted-foreground">
                  <Upload className="mx-auto mb-2 h-10 w-10 opacity-40" />
                  <p className="text-sm">{t('noUploads')}</p>
                </div>
              ) : (
                filteredUploads.map((track) => {
                  const trackKey = track.documentId || String(track.id);
                  return (
                    <TrackItem
                      key={trackKey}
                      track={track}
                      isCurrent={isSameTrack(currentTrack, track)}
                      canSelect={isHost}
                      onSelect={() => onLoadTrack(trackKey)}
                      onDelete={
                        isHost && onDeleteTrack
                          ? () => handleDelete(trackKey)
                          : undefined
                      }
                    />
                  );
                })
              )}
            </div>
          </ScrollArea>

          {/* Drop zone */}
          {!showUploadForm && isHost && (
            <div
              role="button"
              tabIndex={0}
              onClick={openFilePicker}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openFilePicker();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragActive(true);
              }}
              onDragLeave={() => setIsDragActive(false)}
              onDrop={handleDrop}
              className={cn(
                'rounded-lg border-2 border-dashed p-4 text-center transition-colors cursor-pointer',
                isDragActive ? 'border-primary bg-primary/5' : 'border-muted hover:border-muted-foreground/40',
              )}
            >
              <Upload className="mx-auto mb-1.5 h-7 w-7 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {validating
                  ? t('validatingFile')
                  : isDragActive
                    ? t('dropFileHere')
                    : t('dragDropAudio')}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                MP3, OGG, WAV, M4A, WebM, AAC, FLAC • {t('maxFileSize')}
              </p>
              {uploadError && !showUploadForm && (
                <p className="mt-2 text-sm text-destructive">{uploadError}</p>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

interface TrackItemProps {
  track: AudioTrack;
  isCurrent: boolean;
  canSelect: boolean;
  onSelect: () => void;
  onDelete?: () => void;
}

function TrackItem({ track, isCurrent, canSelect, onSelect, onDelete }: TrackItemProps) {
  const coverUrl = getMediaUrl(track.cover?.url);

  return (
    <div
      className={cn(
        'flex items-center gap-2 rounded-lg p-1 transition-colors',
        isCurrent ? 'bg-primary/10 ring-1 ring-primary/20' : 'hover:bg-muted/60',
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        disabled={isCurrent || !canSelect}
        aria-current={isCurrent ? 'true' : undefined}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-md p-1.5 text-left disabled:cursor-default"
      >
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={coverUrl} alt="" className="h-10 w-10 flex-shrink-0 rounded object-cover" />
        ) : (
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded bg-muted text-muted-foreground">
            <Music className="h-5 w-5" />
          </div>
        )}

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div className="hidden w-16 flex-shrink-0 sm:block">
            <MiniWaveform
              data={track.waveformData || null}
              height={28}
              color={isCurrent ? 'primary' : 'muted'}
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{track.title}</p>
            <p className="flex min-w-0 items-center gap-1 truncate text-xs text-muted-foreground">
              {track.artist && <span className="truncate">{track.artist}</span>}
              {track.artist && track.album && <span>•</span>}
              {track.album && <span className="truncate">{track.album}</span>}
              <span className="flex-shrink-0 rounded bg-muted px-1.5 text-[10px]">
                {formatDuration(track.duration)}
              </span>
            </p>
          </div>
        </div>

        {isCurrent && <Play className="h-4 w-4 flex-shrink-0 text-primary" aria-hidden="true" />}
      </button>

      {onDelete && !isCurrent && (
        <button
          type="button"
          onClick={onDelete}
          className="flex-shrink-0 rounded p-1.5 text-destructive transition-colors hover:bg-destructive/10"
          aria-label={`Delete ${track.title}`}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

interface UploadFormProps {
  file: File;
  metadata: { title: string; artist: string; album: string };
  setMetadata: React.Dispatch<
    React.SetStateAction<{ title: string; artist: string; album: string }>
  >;
  onCancel: () => void;
  onUpload: () => void;
  uploading: boolean;
  progress: number;
  error: string;
}

function UploadForm({
  file,
  metadata,
  setMetadata,
  onCancel,
  onUpload,
  uploading,
  progress,
  error,
}: UploadFormProps) {
  const t = useTranslations('audioTogether');

  return (
    <div className="space-y-3 rounded-lg border bg-muted/30 p-3 animate-in slide-in-from-top-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded bg-primary/10">
            <Music className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{file.name}</p>
            <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          disabled={uploading}
          className="rounded p-1 hover:bg-muted disabled:opacity-40"
          aria-label={t('cancel')}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div>
          <label htmlFor="upload-title" className="mb-1 block text-xs font-medium">
            {t('trackTitle')}
          </label>
          <Input
            id="upload-title"
            value={metadata.title}
            onChange={(e) => setMetadata((prev) => ({ ...prev, title: e.target.value }))}
            placeholder={t('trackTitle')}
            maxLength={200}
            disabled={uploading}
          />
        </div>
        <div>
          <label htmlFor="upload-artist" className="mb-1 block text-xs font-medium">
            {t('artist')}
          </label>
          <Input
            id="upload-artist"
            value={metadata.artist}
            onChange={(e) => setMetadata((prev) => ({ ...prev, artist: e.target.value }))}
            placeholder={t('artist')}
            maxLength={200}
            disabled={uploading}
          />
        </div>
        <div>
          <label htmlFor="upload-album" className="mb-1 block text-xs font-medium">
            {t('album')}
          </label>
          <Input
            id="upload-album"
            value={metadata.album}
            onChange={(e) => setMetadata((prev) => ({ ...prev, album: e.target.value }))}
            placeholder={t('album')}
            maxLength={200}
            disabled={uploading}
          />
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {!uploading ? (
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onCancel} className="flex-1">
            {t('cancel')}
          </Button>
          <Button
            size="sm"
            onClick={onUpload}
            className="flex-1"
            disabled={!metadata.title.trim()}
          >
            {t('uploadTrack')}
          </Button>
        </div>
      ) : (
        <div className="space-y-1.5">
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-center text-xs text-muted-foreground">
            {t('uploading')} {progress}%
          </p>
        </div>
      )}
    </div>
  );
}
