'use client';

import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { formatTime, formatDuration, getMediaUrl } from '@/lib/audio-utils';
import { Waveform } from './waveform';
import { SyncIndicator } from './sync-status';
import type { AudioTrack, WaveformData, PlayerStatus, SyncStatus } from '@/types/audio';

interface AudioPlayerProps {
  track: AudioTrack | null;
  waveformData: WaveformData | null;
  status: PlayerStatus;
  isPlaying: boolean;
  canControl: boolean;
  currentPosition: number;
  duration: number;
  volume: number;
  syncStatus: SyncStatus;
  error?: string | null;
  onPlay: () => void;
  onPause: () => void;
  onSeek: (position: number) => void;
  onVolumeChange: (volume: number) => void;
}

export function AudioPlayer({
  track,
  waveformData,
  status,
  isPlaying,
  canControl,
  currentPosition,
  duration,
  volume,
  syncStatus,
  error,
  onPlay,
  onPause,
  onSeek,
  onVolumeChange,
}: AudioPlayerProps) {
  const t = useTranslations('audioTogether');

  if (!track) {
    return (
      <div className="audio-player flex h-full min-h-[320px] flex-col items-center justify-center rounded-xl border bg-card p-8 text-center text-muted-foreground">
        <div className="text-4xl mb-3" aria-hidden="true">🎵</div>
        <p className="text-lg font-medium text-foreground">
          {t('noTrack')}
        </p>
        <p className="text-sm mt-1 max-w-xs">
          {t('noTrackHint')}
        </p>
      </div>
    );
  }

  const totalDuration = duration > 0 ? duration : track.duration || 0;
  const progress = totalDuration > 0 ? Math.min(1, Math.max(0, currentPosition / totalDuration)) : 0;
  const busy = status === 'loading' || status === 'buffering';
  const coverUrl = getMediaUrl(track.cover?.url);

  const handleCircularSeek = (delta: number) => {
    if (!canControl) return;
    onSeek(Math.max(0, Math.min(totalDuration, currentPosition + delta)));
  };

  return (
    <div className="audio-player flex flex-col overflow-hidden rounded-xl border bg-card">
      {/* Track info */}
      <div className="border-b bg-muted/30 px-4 py-3">
        <div className="flex items-center gap-3">
          {coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverUrl}
              alt=""
              className="h-12 w-12 flex-shrink-0 rounded object-cover"
            />
          ) : (
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded bg-primary/10 text-xl" aria-hidden="true">
              🎵
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{track.title}</p>
            <p className="truncate text-sm text-muted-foreground">
              {track.artist || t('unknownArtist')}
              {track.album && ` • ${track.album}`}
            </p>
          </div>
          <div className="flex-shrink-0 font-mono text-sm tabular-nums text-muted-foreground">
            {formatTime(currentPosition)} / {formatDuration(totalDuration)}
          </div>
        </div>
      </div>

      {/* Waveform */}
      <div className="relative px-4 py-5">
        <Waveform
          data={waveformData}
          progress={progress}
          duration={totalDuration}
          currentTime={currentPosition}
          height={180}
          onSeek={canControl ? onSeek : undefined}
          color="accent"
        />
        {busy && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
          </div>
        )}
        {status === 'error' && (
          <div className="absolute inset-0 flex items-center justify-center rounded bg-background/90 px-4 text-center text-sm text-destructive">
            <p>{error || t('loadError')}</p>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="border-t bg-background px-4 py-3">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs">
            <SyncIndicator status={syncStatus} />
            <span className="text-muted-foreground">
              {canControl ? t('hostControls') : t('listenOnly')}
            </span>
          </div>

          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => handleCircularSeek(-15)}
              disabled={!canControl || busy}
              className="rounded-full p-2 transition-colors hover:bg-accent disabled:opacity-40"
              aria-label={t('rewind15')}
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9l-5 5 5 5M15 9l5 5-5 5" />
              </svg>
            </button>

            <button
              type="button"
              onClick={isPlaying ? onPause : onPlay}
              disabled={!canControl || busy || status === 'error'}
              className="rounded-full bg-primary p-3 text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
              aria-label={isPlaying ? t('pause') : t('play')}
            >
              {isPlaying ? (
                <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="6" y="4" width="4" height="16" />
                  <rect x="14" y="4" width="4" height="16" />
                </svg>
              ) : (
                <svg className="ml-1 h-6 w-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleCircularSeek(15)}
              disabled={!canControl || busy}
              className="rounded-full p-2 transition-colors hover:bg-accent disabled:opacity-40"
              aria-label={t('forward15')}
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 9l5 5-5 5M9 9l-5 5 5 5" />
              </svg>
            </button>
          </div>

          {/* Local volume (not synced) */}
          <div className="flex items-center justify-center gap-2 text-sm">
            <button
              type="button"
              onClick={() => onVolumeChange(volume > 0 ? 0 : 1)}
              className="rounded p-1 hover:bg-accent"
              aria-label={volume > 0 ? t('mute') : t('unmute')}
            >
              {volume > 0 ? (
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                </svg>
              ) : (
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                  <line x1="4" y1="4" x2="20" y2="20" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
                </svg>
              )}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              className="h-1 w-28 accent-primary"
              aria-label={t('volume')}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
