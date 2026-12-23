'use client';

import { useEffect, useRef, useState } from 'react';
import { audioEvents, audioRoomApi, getSocket } from '@/lib/socket';
import { useAuth } from '@/contexts/auth-context';
import type {
  AudioRoomState,
  AudioParticipant,
  AudioSyncPayload,
  AudioTrackChangePayload,
  AudioError,
  CreateRoomInput,
  SyncStatus,
  UseRoomReturn,
} from '@/types/audio';

interface JoinCredentials {
  roomId: string;
  password?: string;
  userName: string;
  isGuest: boolean;
}

/**
 * Room Management Hook
 * Handles room lifecycle, participants, and room-level socket events.
 * Playback scheduling is handled separately by `useAudioSync`.
 */
export function useRoom(): UseRoomReturn {
  const { user, isAuthenticated } = useAuth();

  const [room, setRoom] = useState<AudioRoomState | null>(null);
  const [participants, setParticipants] = useState<AudioParticipant[]>([]);
  const [localParticipant, setLocalParticipant] = useState<AudioParticipant | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('disconnected');
  const [error, setError] = useState<AudioError | null>(null);

  const currentRoomIdRef = useRef<string | null>(null);
  const joinCredentialsRef = useRef<JoinCredentials | null>(null);
  const needsRejoinRef = useRef(false);
  const guestNameRef = useRef<string>(
    `Guest-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
  );

  const isHost = room?.userRole === 'host';
  const isAdmin = room?.userRole === 'admin' || isHost;

  // ---------------------------------------------------------------------------
  // SOCKET EVENT HANDLERS
  // ---------------------------------------------------------------------------

  const handleRoomState = (state: AudioRoomState) => {
    setRoom(state);
    setParticipants(state.participants || []);
    setSyncStatus('synced');
    setError(null);

    const local = (state.participants || []).find(
      (p) => p.socketId === getSocket().id,
    );
    if (local) setLocalParticipant(local);
  };

  const handleUserJoined = (participant: AudioParticipant) => {
    setParticipants((prev) => {
      if (prev.some((p) => p.socketId === participant.socketId)) return prev;
      return [...prev, participant];
    });
    setRoom((prev) =>
      prev && !prev.participants.some((p) => p.socketId === participant.socketId)
        ? {
            ...prev,
            participants: [...prev.participants, participant],
            userCount: prev.userCount + 1,
          }
        : prev,
    );
  };

  const handleUserLeft = (data: { socketId: string; userName: string }) => {
    setParticipants((prev) => prev.filter((p) => p.socketId !== data.socketId));
    setRoom((prev) =>
      prev
        ? {
            ...prev,
            participants: prev.participants.filter((p) => p.socketId !== data.socketId),
            userCount: Math.max(0, prev.userCount - 1),
          }
        : prev,
    );
  };

  const handleSyncPlay = (payload: AudioSyncPayload) => {
    setSyncStatus('synced');
    setRoom((prev) =>
      prev ? { ...prev, isPlaying: true, currentPosition: payload.position } : prev,
    );
  };

  const handleSyncPause = (payload: AudioSyncPayload) => {
    setSyncStatus('synced');
    setRoom((prev) =>
      prev ? { ...prev, isPlaying: false, currentPosition: payload.position } : prev,
    );
  };

  const handleSyncSeek = (payload: AudioSyncPayload) => {
    setSyncStatus('synced');
    setRoom((prev) =>
      prev ? { ...prev, currentPosition: payload.position } : prev,
    );
  };

  const handleSyncTrackChange = (payload: AudioTrackChangePayload) => {
    setSyncStatus('synced');
    setRoom((prev) =>
      prev
        ? {
            ...prev,
            currentTrack: payload.track,
            currentPosition: payload.position ?? 0,
            isPlaying: false,
          }
        : prev,
    );
  };

  const handleSyncCorrection = () => {
    setSyncStatus('synced');
  };

  const handleError = (err: AudioError) => {
    setError(err);

    const fatal =
      err.code === 'KICKED' ||
      err.code === 'BANNED' ||
      err.code === 'ROOM_NOT_FOUND' ||
      err.code === 'ROOM_FULL' ||
      err.code === 'AUTH_REQUIRED';

    if (fatal) {
      joinCredentialsRef.current = null;
      currentRoomIdRef.current = null;
      setRoom(null);
      setParticipants([]);
      setLocalParticipant(null);
      setSyncStatus('disconnected');
    }
  };

  // ---------------------------------------------------------------------------
  // EFFECT: REGISTER SOCKET LISTENERS + CONNECTION
  // ---------------------------------------------------------------------------

  useEffect(() => {
    const socket = getSocket();

    const handleConnect = () => {
      setIsConnected(true);
      if (needsRejoinRef.current && joinCredentialsRef.current) {
        needsRejoinRef.current = false;
        audioEvents.joinRoom(joinCredentialsRef.current);
      }
    };
    const handleDisconnect = () => {
      setIsConnected(false);
      setSyncStatus('disconnected');
      if (joinCredentialsRef.current) {
        needsRejoinRef.current = true;
      }
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    audioEvents.onRoomState(handleRoomState);
    audioEvents.onUserJoined(handleUserJoined);
    audioEvents.onUserLeft(handleUserLeft);
    audioEvents.onSyncPlay(handleSyncPlay);
    audioEvents.onSyncPause(handleSyncPause);
    audioEvents.onSyncSeek(handleSyncSeek);
    audioEvents.onSyncTrackChange(handleSyncTrackChange);
    audioEvents.onSyncCorrection(handleSyncCorrection);
    audioEvents.onError(handleError);

    audioEvents.connect();
    if (socket.connected) setIsConnected(true);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);

      audioEvents.offRoomState(handleRoomState);
      audioEvents.offUserJoined(handleUserJoined);
      audioEvents.offUserLeft(handleUserLeft);
      audioEvents.offSyncPlay(handleSyncPlay);
      audioEvents.offSyncPause(handleSyncPause);
      audioEvents.offSyncSeek(handleSyncSeek);
      audioEvents.offSyncTrackChange(handleSyncTrackChange);
      audioEvents.offSyncCorrection(handleSyncCorrection);
      audioEvents.offError(handleError);
    };
    // Handlers only use refs and stable state setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------------------------------------------------------------------------
  // ACTIONS
  // ---------------------------------------------------------------------------

  const createRoom = async (input: CreateRoomInput): Promise<string> => {
    try {
      setError(null);
      const response = await audioRoomApi.create(input);
      const newRoom = response.data;
      const id = newRoom.slug || newRoom.documentId || newRoom.id;
      currentRoomIdRef.current = id;
      return id;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create room';
      setError({ code: 'SERVER_ERROR', message });
      throw err;
    }
  };

  const joinRoom = async (roomId: string, password?: string): Promise<void> => {
    setError(null);
    currentRoomIdRef.current = roomId;

    const userName =
      isAuthenticated && user?.username
        ? user.username
        : guestNameRef.current;
    const isGuest = !isAuthenticated;

    const credentials: JoinCredentials = { roomId, password, userName, isGuest };
    joinCredentialsRef.current = credentials;
    needsRejoinRef.current = false;

    audioEvents.connect();
    audioEvents.joinRoom(credentials);
    setSyncStatus('syncing');
  };

  const leaveRoom = () => {
    if (currentRoomIdRef.current) {
      audioEvents.leaveRoom(currentRoomIdRef.current);
    }
    joinCredentialsRef.current = null;
    needsRejoinRef.current = false;
    currentRoomIdRef.current = null;

    setRoom(null);
    setParticipants([]);
    setLocalParticipant(null);
    setSyncStatus('disconnected');
    setError(null);
  };

  const loadTrack = (trackId: string) => {
    if (!currentRoomIdRef.current || !isAdmin) return;
    audioEvents.hostLoadTrack(currentRoomIdRef.current, trackId, Date.now());
  };

  const play = (position: number) => {
    if (!currentRoomIdRef.current || !isAdmin) return;
    audioEvents.hostPlay(currentRoomIdRef.current, position, Date.now());
  };

  const pause = (position: number) => {
    if (!currentRoomIdRef.current || !isAdmin) return;
    audioEvents.hostPause(currentRoomIdRef.current, position, Date.now());
  };

  const seek = (position: number) => {
    if (!currentRoomIdRef.current || !isAdmin) return;
    audioEvents.hostSeek(currentRoomIdRef.current, position, Date.now());
  };

  const kickUser = (socketId: string) => {
    if (!currentRoomIdRef.current || !isHost) return;
    audioEvents.kickUser(currentRoomIdRef.current, socketId);
  };

  const banUser = (socketId: string) => {
    if (!currentRoomIdRef.current || !isHost) return;
    audioEvents.banUser(currentRoomIdRef.current, socketId);
  };

  const promoteUser = (socketId: string) => {
    if (!currentRoomIdRef.current || !isHost) return;
    audioEvents.promoteUser(currentRoomIdRef.current, socketId);
  };

  const clearError = () => setError(null);

  return {
    room,
    participants,
    localParticipant,
    isHost,
    isAdmin,
    isConnected,
    syncStatus,
    error,
    createRoom,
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
  };
}
