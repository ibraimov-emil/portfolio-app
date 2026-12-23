'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Lock, Volume2 } from 'lucide-react';
import { Container } from '@/components/shared/container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { AudioPlayer } from '@/components/features/audio-together/audio-player';
import { RoomHeader } from '@/components/features/audio-together/room-header';
import { ParticipantsPanel } from '@/components/features/audio-together/participants-panel';
import { TrackSelector } from '@/components/features/audio-together/track-selector';
import { SyncStatus } from '@/components/features/audio-together/sync-status';
import { useAudioSync } from '@/components/features/audio-together/use-audio-sync';
import { useRoom } from '@/components/features/audio-together/use-room';
import { useTrackLibrary } from '@/components/features/audio-together/use-track-library';
import { useAuth } from '@/contexts/auth-context';
import { audioRoomApi } from '@/lib/socket';
import type { AudioErrorCode, AudioRoom } from '@/types/audio';

export default function AudioRoomPage() {
  const t = useTranslations('audioTogether');
  const router = useRouter();
  const params = useParams<{ roomId: string }>();
  const rawRoomId = Array.isArray(params?.roomId) ? params.roomId[0] : params?.roomId;
  const roomId = decodeURIComponent(String(rawRoomId || ''));

  const { isLoading: authLoading, user } = useAuth();

  const roomState = useRoom();
  const engine = useAudioSync();
  const library = useTrackLibrary();

  const {
    room,
    participants,
    localParticipant,
    isHost,
    isAdmin,
    isConnected,
    error,
    joinRoom,
    leaveRoom,
    loadTrack,
    play,
    pause,
    seek,
    kickUser,
    banUser,
    promoteUser,
    clearError,
  } = roomState;

  const [meta, setMeta] = useState<AudioRoom | null>(null);
  const [checking, setChecking] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [needsPassword, setNeedsPassword] = useState(false);
  const [password, setPassword] = useState('');

  const initRef = useRef(false);

  // Initial room lookup + join flow (waits for auth to resolve).
  useEffect(() => {
    if (authLoading) return;
    if (initRef.current) return;
    initRef.current = true;

    let cancelled = false;

    const init = async () => {
      setChecking(true);
      try {
        const response = await audioRoomApi.get(roomId);
        if (cancelled) return;

        const roomData = response.data;
        setMeta(roomData);

        let urlPassword: string | undefined;
        try {
          urlPassword =
            new URLSearchParams(window.location.search).get('password') || undefined;
        } catch {
          urlPassword = undefined;
        }

        if (!roomData.isPublic && !urlPassword) {
          setNeedsPassword(true);
          setChecking(false);
          return;
        }

        setChecking(false);
        void joinRoom(roomId, urlPassword);
      } catch (err) {
        if (cancelled) return;
        console.error('[AudioRoom] Failed to load room:', err);
        setNotFound(true);
        setChecking(false);
      }
    };

    void init();

    return () => {
      cancelled = true;
    };
    // joinRoom is intentionally not a dependency: join once per room.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, authLoading]);

  // Load available tracks once.
  useEffect(() => {
    void library.fetchTracks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prompt for the password again if the socket rejects it.
  useEffect(() => {
    if (error?.code === 'INVALID_PASSWORD') {
      setNeedsPassword(true);
    }
  }, [error]);

  // Leave the room + release the audio engine on unmount.
  useEffect(() => {
    return () => {
      engine.stop();
      leaveRoom();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;
    setNeedsPassword(false);
    clearError();
    void joinRoom(roomId, password.trim());
  };

  const handleLeave = useCallback(() => {
    engine.stop();
    leaveRoom();
    router.push('/practice/audio-together');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const handleCopyLink = useCallback(() => {
    if (typeof window === 'undefined') return;
    const slug = room?.slug || roomId;
    const url = `${window.location.origin}/practice/audio-together/r/${encodeURIComponent(slug)}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
  }, [room?.slug, roomId]);

  const handlePlay = () => {
    void engine.unlock();
    const position = engine.getPosition();
    const total = engine.duration || room?.currentTrack?.duration || 0;
    // Restart from the beginning when playback already reached the end.
    play(total > 0 && position >= total - 0.25 ? 0 : position);
  };

  const handlePause = () => {
    pause(engine.getPosition());
  };

  const handleSeek = (position: number) => {
    if (!isAdmin) return;
    seek(position);
  };

  const handleUploadTrack = async (
    file: File,
    metadata: { title: string; artist?: string; album?: string },
  ) => {
    const uploaded = await library.uploadTrack({
      file,
      title: metadata.title,
      artist: metadata.artist,
      album: metadata.album,
    });
    // If the room has nothing loaded yet, make the fresh upload current.
    if (isAdmin && !room?.currentTrack) {
      loadTrack(uploaded.documentId || String(uploaded.id));
    }
  };

  const handleDeleteTrack = async (trackId: string) => {
    await library.deleteTrack(trackId);
  };

  // ---------------------------------------------------------------------------
  // RENDER STATES
  // ---------------------------------------------------------------------------

  if (checking) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
          <p className="text-sm">{t('connecting')}</p>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4">
        <Card className="w-full max-w-md text-center">
          <CardContent className="pt-6">
            <h1 className="mb-2 text-xl font-semibold">{t('roomNotFound')}</h1>
            <p className="mb-5 text-sm text-muted-foreground">{t('roomNotFoundDesc')}</p>
            <Button onClick={() => router.push('/practice/audio-together')}>
              {t('backToLobby')}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!room && needsPassword) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                <Lock className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h1 className="text-lg font-semibold">
                  {meta?.name || t('passwordGateTitle')}
                </h1>
                <p className="text-sm text-muted-foreground">{t('passwordGateDesc')}</p>
              </div>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-3">
              <div>
                <label htmlFor="room-password" className="mb-1 block text-sm font-medium">
                  {t('roomPassword')}
                </label>
                <Input
                  id="room-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('passwordPlaceholder')}
                  autoFocus
                  autoComplete="off"
                />
              </div>
              {error?.code === 'INVALID_PASSWORD' && (
                <p className="text-sm text-destructive">{t('wrongPassword')}</p>
              )}
              <div className="flex gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => router.push('/practice/audio-together')}
                >
                  {t('backToLobby')}
                </Button>
                <Button type="submit" className="flex-1" disabled={!password.trim()}>
                  {t('enterRoom')}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!room) {
    if (error) {
      const messageKey = getFatalErrorKey(error.code);
      return (
        <div className="flex min-h-[70vh] items-center justify-center px-4">
          <Card className="w-full max-w-md text-center">
            <CardContent className="pt-6">
              <h1 className="mb-2 text-xl font-semibold">{t(messageKey)}</h1>
              <p className="mb-5 text-sm text-muted-foreground">
                {error.message || t('joinFailed')}
              </p>
              <Button onClick={() => router.push('/practice/audio-together')}>
                {t('backToLobby')}
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }

    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
          <p className="text-sm">{t('connecting')}</p>
        </div>
      </div>
    );
  }

  const currentTrack = room.currentTrack ?? engine.track ?? null;
  const displaySyncStatus = !isConnected ? 'disconnected' : engine.syncInfo.status;
  const nonFatalError =
    error && error.code !== 'INVALID_PASSWORD' ? error : null;

  return (
    <main className="min-h-screen py-6">
      <Container>
        <RoomHeader
          room={room}
          isHost={isHost}
          onCopyLink={handleCopyLink}
          onLeave={handleLeave}
          className="mb-4 rounded-xl border"
        />

        {engine.needsUnlock && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3">
            <div className="flex items-center gap-2 text-sm">
              <Volume2 className="h-4 w-4 text-primary" />
              <span>{t('enableAudioDesc')}</span>
            </div>
            <Button size="sm" onClick={() => void engine.unlock()}>
              {t('enableAudio')}
            </Button>
          </div>
        )}

        {nonFatalError && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            <span>{nonFatalError.message}</span>
            <button
              type="button"
              onClick={clearError}
              className="text-xs underline underline-offset-2"
            >
              {t('dismiss')}
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,260px)_minmax(0,1fr)_minmax(0,360px)]">
          <ParticipantsPanel
            className="order-3 max-h-[70vh] xl:order-1"
            participants={participants}
            localParticipant={localParticipant}
            isHost={isHost}
            onKick={kickUser}
            onBan={banUser}
            onPromote={promoteUser}
          />

          <div className="order-1 flex min-w-0 flex-col gap-4 xl:order-2">
            <AudioPlayer
              track={currentTrack}
              waveformData={engine.waveformData ?? currentTrack?.waveformData ?? null}
              status={engine.status}
              isPlaying={engine.isPlaying}
              canControl={isAdmin}
              currentPosition={engine.position}
              duration={engine.duration || currentTrack?.duration || 0}
              volume={engine.volume}
              syncStatus={displaySyncStatus}
              error={engine.error}
              onPlay={handlePlay}
              onPause={handlePause}
              onSeek={handleSeek}
              onVolumeChange={engine.setVolume}
            />

            <div className="rounded-xl border bg-card p-4">
              <h3 className="mb-2 text-sm font-medium">{t('syncDetails')}</h3>
              <SyncStatus
                syncInfo={engine.syncInfo}
                showDetails
                onRecalibrate={() => void engine.calibrate()}
              />
            </div>
          </div>

          <TrackSelector
            className="order-2 max-h-[75vh] xl:order-3"
            tracks={library.tracks}
            currentTrack={currentTrack}
            isHost={isAdmin}
            isLoading={library.isLoading}
            onLoadTrack={(trackId) => {
              if (isAdmin) loadTrack(trackId);
            }}
            onUploadTrack={handleUploadTrack}
            onDeleteTrack={isHost && user ? handleDeleteTrack : undefined}
          />
        </div>
      </Container>
    </main>
  );
}

function getFatalErrorKey(code: AudioErrorCode | string): string {
  switch (code) {
    case 'KICKED':
      return 'errorKicked';
    case 'BANNED':
      return 'errorBanned';
    case 'ROOM_FULL':
      return 'errorRoomFull';
    case 'AUTH_REQUIRED':
      return 'errorAuthRequired';
    default:
      return 'roomNotFound';
  }
}
