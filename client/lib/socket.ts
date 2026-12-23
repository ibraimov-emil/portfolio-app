import { io, Socket } from 'socket.io-client';
import { getCookie, COOKIE_NAMES } from './cookies';

// ============================================================================
// SOCKET INSTANCE (Singleton)
// ============================================================================

let socket: Socket | null = null;

export const getSocket = (): Socket => {
  if (!socket) {
    const token = getCookie(COOKIE_NAMES.AUTH_TOKEN);

    // Use the base URL without /api for WebSocket connection
    const wsUrl = process.env.NEXT_PUBLIC_API_URL_IMAGE || 'http://localhost:1337';

    socket = io(wsUrl, {
      auth: {
        token: token || null,
      },
      transports: ['websocket', 'polling'],
      autoConnect: false,
    });

    socket.on('connect', () => {
      console.log('[Socket] Connected:', socket?.id);
    });

    socket.on('disconnect', (reason) => {
      console.log('[Socket] Disconnected:', reason);
    });

    socket.on('connect_error', (error) => {
      console.error('[Socket] Connection error:', error);
    });
  }

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

// ============================================================================
// AUDIO EVENT HELPERS (Type-safe emit/on)
// ============================================================================

import type {
  AudioTrack,
  AudioParticipant,
  AudioRoomState,
  AudioSyncPayload,
  AudioTrackChangePayload,
  AudioError,
  AudioRoom,
  CreateRoomInput,
  AudioErrorCode,
  WaveformData,
} from '@/types/audio';

// Type-safe emit with acknowledgment
export const emitWithAck = <T, R>(
  event: string,
  data: T,
  timeout = 5000
): Promise<R> => {
  const s = getSocket();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Ack timeout for ${event}`));
    }, timeout);

    s.emit(event, data, (response: R) => {
      clearTimeout(timer);
      resolve(response);
    });
  });
};

// ============================================================================
// CHAT EVENTS (Existing)
// ============================================================================

export interface ChatMessage {
  id: string;
  text: string;
  sender: {
    id: string;
    name: string;
    isAuthenticated: boolean;
  };
  timestamp: Date;
  room: string;
}

export const chatEvents = {
  // Client -> Server
  joinRoom: (room: string, userName: string, isAuthenticated: boolean) => {
    getSocket().emit('join-room', { room, userName, isAuthenticated });
  },
  leaveRoom: (room: string) => {
    getSocket().emit('leave-room', { room });
  },
  sendMessage: (text: string, room: string, sender: { name: string; isAuthenticated: boolean }) => {
    getSocket().emit('send-message', { text, room, sender });
  },
  typing: (room: string, userName: string) => {
    getSocket().emit('typing', { room, userName });
  },

  // Server -> Client listeners
  onMessage: (cb: (msg: ChatMessage) => void) => {
    getSocket().on('message', cb);
  },
  onPreviousMessages: (cb: (msgs: ChatMessage[]) => void) => {
    getSocket().on('previous-messages', cb);
  },
  onUserTyping: (cb: (data: { userName: string }) => void) => {
    getSocket().on('user-typing', cb);
  },

  // Off helpers
  offMessage: (cb?: (msg: ChatMessage) => void) => {
    getSocket().off('message', cb);
  },
  offPreviousMessages: (cb?: (msgs: ChatMessage[]) => void) => {
    getSocket().off('previous-messages', cb);
  },
  offUserTyping: (cb?: (data: { userName: string }) => void) => {
    getSocket().off('user-typing', cb);
  },
};

// ============================================================================
// AUDIO EVENTS (New)
// ============================================================================

export const audioEvents = {
  // ---------------------------------------------------------------------------
  // Client -> Server
  // ---------------------------------------------------------------------------

  /**
   * Ping server for clock synchronization (NTP-style).
   * The backend sends its timestamp through the Socket.IO ack callback.
   */
  ping: (timeout = 3000): Promise<number> => {
    const s = getSocket();
    if (!s.connected) s.connect();

    return new Promise<number>((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        reject(new Error('Ping timeout'));
      }, timeout);

      s.emit('audio-ping', (serverTime: number) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(serverTime);
      });
    });
  },

  /** Join an audio room */
  joinRoom: (data: {
    roomId: string;
    password?: string;
    userName: string;
    isGuest?: boolean;
  }) => {
    getSocket().emit('audio-join-room', data);
  },

  /** Leave an audio room */
  leaveRoom: (roomId: string) => {
    getSocket().emit('audio-leave-room', { roomId });
  },

  /** Host: Start playback */
  hostPlay: (roomId: string, position: number, serverTime: number) => {
    getSocket().emit('audio-host-play', { roomId, position, serverTime });
  },

  /** Host: Pause playback */
  hostPause: (roomId: string, position: number, serverTime: number) => {
    getSocket().emit('audio-host-pause', { roomId, position, serverTime });
  },

  /** Host: Seek to position */
  hostSeek: (roomId: string, position: number, serverTime: number) => {
    getSocket().emit('audio-host-seek', { roomId, position, serverTime });
  },

  /** Host: Load a new track */
  hostLoadTrack: (roomId: string, trackId: string, serverTime: number) => {
    getSocket().emit('audio-host-load-track', { roomId, trackId, serverTime });
  },

  /** Request full state sync */
  requestSync: (roomId: string) => {
    getSocket().emit('audio-request-sync', { roomId });
  },

  /** Host: promote a listener to admin */
  promoteUser: (roomId: string, socketId: string) => {
    getSocket().emit('audio-promote-user', { roomId, socketId });
  },

  /** Host: kick a participant */
  kickUser: (roomId: string, socketId: string) => {
    getSocket().emit('audio-kick-user', { roomId, socketId });
  },

  /** Host: ban a participant */
  banUser: (roomId: string, socketId: string) => {
    getSocket().emit('audio-ban-user', { roomId, socketId });
  },

  // ---------------------------------------------------------------------------
  // Server -> Client Listeners
  // ---------------------------------------------------------------------------

  /** Full room state received on join */
  onRoomState: (cb: (state: AudioRoomState) => void) => {
    getSocket().on('audio-room-state', cb);
  },

  /** New participant joined */
  onUserJoined: (cb: (participant: AudioParticipant) => void) => {
    getSocket().on('audio-user-joined', cb);
  },

  /** Participant left */
  onUserLeft: (cb: (data: { socketId: string; userName: string }) => void) => {
    getSocket().on('audio-user-left', cb);
  },

  /** Sync: play command */
  onSyncPlay: (cb: (payload: AudioSyncPayload) => void) => {
    getSocket().on('audio-sync-play', cb);
  },

  /** Sync: pause command */
  onSyncPause: (cb: (payload: AudioSyncPayload) => void) => {
    getSocket().on('audio-sync-pause', cb);
  },

  /** Sync: seek command */
  onSyncSeek: (cb: (payload: AudioSyncPayload) => void) => {
    getSocket().on('audio-sync-seek', cb);
  },

  /** Sync: track changed */
  onSyncTrackChange: (cb: (payload: AudioTrackChangePayload) => void) => {
    getSocket().on('audio-sync-track-change', cb);
  },

  /** Sync: drift correction */
  onSyncCorrection: (cb: (payload: AudioSyncPayload) => void) => {
    getSocket().on('audio-sync-correction', cb);
  },

  /** Pong response for clock sync */
  onPong: (cb: (data: { serverTime: number; clientSent: number }) => void) => {
    getSocket().on('audio-pong', cb);
  },

  /** Error from server */
  onError: (cb: (error: AudioError) => void) => {
    getSocket().on('audio-error', cb);
  },

  // ---------------------------------------------------------------------------
  // Off Helpers
  // ---------------------------------------------------------------------------

  offRoomState: (cb?: (state: AudioRoomState) => void) => {
    getSocket().off('audio-room-state', cb);
  },
  offUserJoined: (cb?: (participant: AudioParticipant) => void) => {
    getSocket().off('audio-user-joined', cb);
  },
  offUserLeft: (cb?: (data: { socketId: string; userName: string }) => void) => {
    getSocket().off('audio-user-left', cb);
  },
  offSyncPlay: (cb?: (payload: AudioSyncPayload) => void) => {
    getSocket().off('audio-sync-play', cb);
  },
  offSyncPause: (cb?: (payload: AudioSyncPayload) => void) => {
    getSocket().off('audio-sync-pause', cb);
  },
  offSyncSeek: (cb?: (payload: AudioSyncPayload) => void) => {
    getSocket().off('audio-sync-seek', cb);
  },
  offSyncTrackChange: (cb?: (payload: AudioTrackChangePayload) => void) => {
    getSocket().off('audio-sync-track-change', cb);
  },
  offSyncCorrection: (cb?: (payload: AudioSyncPayload) => void) => {
    getSocket().off('audio-sync-correction', cb);
  },
  offPong: (cb?: (data: { serverTime: number; clientSent: number }) => void) => {
    getSocket().off('audio-pong', cb);
  },
  offError: (cb?: (error: AudioError) => void) => {
    getSocket().off('audio-error', cb);
  },

  // ---------------------------------------------------------------------------
  // Connection Management
  // ---------------------------------------------------------------------------

  /** Connect socket if not connected */
  connect: () => {
    const s = getSocket();
    if (!s.connected) {
      s.connect();
    }
  },

  /** Disconnect socket */
  disconnect: () => {
    disconnectSocket();
  },

  /** Check if connected */
  isConnected: () => getSocket().connected,

  /** Get socket ID */
  getId: () => getSocket().id,
};

// ============================================================================
// API HELPERS (REST calls to Strapi)
// ============================================================================

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:1337/api';

async function fetchApi<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getCookie(COOKIE_NAMES.AUTH_TOKEN);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.error?.message || error.message || `HTTP ${response.status}`);
  }

  return response.json();
}

// Room API
export const audioRoomApi = {
  /** Get list of public rooms */
  list: (params?: { page?: number; pageSize?: number; sort?: string }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set('pagination[page]', params.page.toString());
    if (params?.pageSize) query.set('pagination[pageSize]', params.pageSize.toString());
    if (params?.sort) query.set('sort', params.sort);
    query.set('filters[isPublic]', 'true');
    query.set('populate', '*');
    return fetchApi<{ data: AudioRoom[]; meta: any }>(`/audio-rooms?${query}`);
  },

  /** Get single room by slug or documentId */
  get: (id: string) => {
    const query = new URLSearchParams();
    query.set('populate', '*');
    return fetchApi<{ data: AudioRoom }>(`/audio-rooms/${id}?${query}`);
  },

  /** Create new room */
  create: (input: CreateRoomInput) => {
    return fetchApi<{ data: AudioRoom }>('/audio-rooms', {
      method: 'POST',
      body: JSON.stringify({ data: input }),
    });
  },

  /** Update room */
  update: (id: string, data: Partial<CreateRoomInput>) => {
    return fetchApi<{ data: AudioRoom }>(`/audio-rooms/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ data }),
    });
  },

  /** Delete room */
  delete: (id: string) => {
    return fetchApi<{ data: AudioRoom }>(`/audio-rooms/${id}`, {
      method: 'DELETE',
    });
  },
};

// Track API
export const audioTrackApi = {
  /** Get list of library tracks */
  list: (params?: { page?: number; pageSize?: number; sort?: string; q?: string }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set('pagination[page]', params.page.toString());
    if (params?.pageSize) query.set('pagination[pageSize]', params.pageSize.toString());
    if (params?.sort) query.set('sort', params.sort);
    if (params?.q) query.set('filters[$or][0][title][$containsi]', params.q);
    query.set('populate[audioFile]', 'true');
    query.set('populate[cover]', 'true');
    return fetchApi<{ data: AudioTrack[]; meta: any }>(`/audio-tracks?${query}`);
  },

  /** Get single track */
  get: (id: string) => {
    const query = new URLSearchParams();
    query.set('populate[audioFile]', 'true');
    query.set('populate[cover]', 'true');
    return fetchApi<{ data: AudioTrack }>(`/audio-tracks/${id}?${query}`);
  },

  /** Upload new track (multipart) */
  upload: async (
    file: File,
    metadata: {
      title: string;
      artist?: string;
      album?: string;
      duration?: number;
      waveformData?: WaveformData | null;
      source?: 'library' | 'user_upload';
    }
  ) => {
    const token = getCookie(COOKIE_NAMES.AUTH_TOKEN);
    const formData = new FormData();
    formData.append('files.audioFile', file);
    formData.append('data', JSON.stringify({
      title: metadata.title,
      artist: metadata.artist,
      album: metadata.album,
      duration: metadata.duration ?? 0,
      waveformData: metadata.waveformData ?? null,
      source: metadata.source ?? 'user_upload',
      mimeType: file.type,
      size: file.size,
    }));

    const response = await fetch(`${API_BASE}/audio-tracks`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Upload failed' }));
      throw new Error(error.error?.message || error.message || 'Upload failed');
    }

    return response.json() as Promise<{ data: AudioTrack }>;
  },

  /** Delete track */
  delete: (id: string) => {
    return fetchApi<{ data: AudioTrack }>(`/audio-tracks/${id}`, {
      method: 'DELETE',
    });
  },
};

// Tag API
export const audioTagApi = {
  list: () => {
    return fetchApi<{ data: Array<{ id: string; name: string; color: string; category: string }> }>('/audio-tags?pagination[pageSize]=100');
  },
};