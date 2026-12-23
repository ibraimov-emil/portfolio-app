/**
 * Audio Together types
 * Shared between frontend and backend (via Socket.IO events)
 */

// ============================================================================
// TRACK
// ============================================================================
export interface AudioTrack {
  id: string;
  documentId?: string;
  title: string;
  artist?: string;
  album?: string;
  cover?: { url: string } | null;
  duration: number; // seconds
  audioFile: { url: string };
  waveformData?: WaveformData | null;
  source?: 'library' | 'user_upload';
  mimeType?: string;
  size?: number;
  playCount?: number;
}

export interface WaveformData {
  peaks: number[]; // normalized 0..1
  sampleRate: number;
}

// ============================================================================
// ROOM
// ============================================================================
export interface AudioRoom {
  id: string;
  documentId?: string;
  name: string;
  slug: string;
  description?: string;
  isPublic: boolean;
  passwordHash?: string; // only on server
  maxUsers: number;
  currentPosition: number;
  isPlaying: boolean;
  currentTrack?: AudioTrack | null;
  host?: { id: string; username: string } | null;
  admins?: Array<{ id: string; username: string }>;
  bannedUsers?: Array<{ id: string }>;
  settings: AudioRoomSettings;
  createdAt: string;
  updatedAt: string;
}

export interface AudioRoomSettings {
  allowChat: boolean;
  allowTrackVote: boolean;
  requireAuth: boolean;
}

export interface CreateRoomInput {
  name: string;
  description?: string;
  isPublic: boolean;
  password?: string;
  maxUsers?: number;
  settings?: Partial<AudioRoomSettings>;
}

// ============================================================================
// PARTICIPANT
// ============================================================================
export type ParticipantRole = 'host' | 'admin' | 'listener';

export interface AudioParticipant {
  socketId: string;
  userId?: string;
  guestId?: string;
  displayName: string;
  role: ParticipantRole;
  joinedAt: number;
  latencyMs: number;
}

// ============================================================================
// ROOM STATE (client-side)
// ============================================================================
export interface AudioRoomState {
  id: string;
  name: string;
  slug: string;
  isPublic: boolean;
  maxUsers: number;
  hostSocketId: string;
  participants: AudioParticipant[];
  currentTrack: AudioTrack | null;
  currentPosition: number;
  isPlaying: boolean;
  settings: AudioRoomSettings;
  createdAt: number;
  userCount: number;
  userRole: ParticipantRole | 'none';
  /** Server timestamp (ms) at which `currentPosition` was captured. */
  serverTime?: number;
}

// ============================================================================
// SYNC PAYLOADS
// ============================================================================
export interface AudioSyncPayload {
  position: number;
  serverTime: number;
  initiator: string;
}

export interface AudioTrackChangePayload {
  track: AudioTrack;
  position: number;
  serverTime: number;
}

// ============================================================================
// SOCKET EVENTS (Client -> Server)
// ============================================================================
export interface AudioClientToServerEvents {
  'audio-ping': (ack: (serverTime: number) => void) => void;
  'audio-join-room': (data: {
    roomId: string;
    password?: string;
    userName: string;
    isGuest?: boolean;
  }) => void;
  'audio-leave-room': (data: { roomId: string }) => void;
  'audio-host-play': (data: { roomId: string; position: number; serverTime: number }) => void;
  'audio-host-pause': (data: { roomId: string; position: number; serverTime: number }) => void;
  'audio-host-seek': (data: { roomId: string; position: number; serverTime: number }) => void;
  'audio-host-load-track': (data: { roomId: string; trackId: string; serverTime: number }) => void;
  'audio-request-sync': (data: { roomId: string }) => void;
  'audio-kick-user': (data: { roomId: string; socketId: string }) => void;
  'audio-ban-user': (data: { roomId: string; socketId: string }) => void;
  'audio-promote-user': (data: { roomId: string; socketId: string }) => void;
}

// ============================================================================
// SOCKET EVENTS (Server -> Client)
// ============================================================================
export interface AudioServerToClientEvents {
  'audio-room-state': (state: AudioRoomState) => void;
  'audio-user-joined': (participant: AudioParticipant) => void;
  'audio-user-left': (data: { socketId: string; userName: string }) => void;
  'audio-sync-play': (payload: AudioSyncPayload) => void;
  'audio-sync-pause': (payload: AudioSyncPayload) => void;
  'audio-sync-seek': (payload: AudioSyncPayload) => void;
  'audio-sync-track-change': (payload: AudioTrackChangePayload) => void;
  'audio-sync-correction': (payload: AudioSyncPayload) => void;
  'audio-pong': (data: { serverTime: number; clientSent: number }) => void;
  'audio-error': (error: { code: string; message: string }) => void;
}

// ============================================================================
// API RESPONSES
// ============================================================================
export interface AudioRoomListResponse {
  data: AudioRoom[];
  meta: {
    pagination: {
      page: number;
      pageSize: number;
      pageCount: number;
      total: number;
    };
  };
}

export interface AudioTrackListResponse {
  data: AudioTrack[];
  meta: {
    pagination: {
      page: number;
      pageSize: number;
      pageCount: number;
      total: number;
    };
  };
}

// ============================================================================
// UPLOAD
// ============================================================================
export interface UploadTrackInput {
  file: File;
  title: string;
  artist?: string;
  album?: string;
  tags?: string[];
}

export interface UploadTrackResponse {
  track: AudioTrack;
  waveformData: WaveformData;
}

// ============================================================================
// ERROR CODES
// ============================================================================
export type AudioErrorCode =
  | 'ROOM_NOT_FOUND'
  | 'INVALID_PASSWORD'
  | 'ROOM_FULL'
  | 'BANNED'
  | 'KICKED'
  | 'AUTH_REQUIRED'
  | 'NOT_AUTHORIZED'
  | 'TRACK_NOT_FOUND'
  | 'SERVER_ERROR'
  | 'UPLOAD_FAILED'
  | 'INVALID_FILE_TYPE'
  | 'FILE_TOO_LARGE';

export interface AudioError {
  code: AudioErrorCode;
  message: string;
}

// ============================================================================
// PLAYER STATE
// ============================================================================
export type PlayerStatus = 'idle' | 'loading' | 'ready' | 'playing' | 'paused' | 'error' | 'buffering';

export interface PlayerState {
  status: PlayerStatus;
  duration: number;
  currentTime: number;
  buffered: TimeRanges | null;
  volume: number;
  playbackRate: number;
  error?: string;
}

// ============================================================================
// SYNC STATUS
// ============================================================================
export type SyncStatus = 'synced' | 'syncing' | 'drift' | 'disconnected' | 'calibrating';

export interface SyncInfo {
  status: SyncStatus;
  offset: number; // ms
  rtt: number; // ms
  lastSync: number; // timestamp
  drift?: number; // ms
}

// ============================================================================
// HOOKS RETURN TYPES
// ============================================================================
export interface UseAudioSyncReturn {
  syncInfo: SyncInfo;
  status: PlayerStatus;
  track: AudioTrack | null;
  waveformData: WaveformData | null;
  position: number;
  duration: number;
  volume: number;
  isPlaying: boolean;
  needsUnlock: boolean;
  error: string | null;
  calibrate: () => Promise<void>;
  setVolume: (volume: number) => void;
  getPosition: () => number;
  unlock: () => Promise<void>;
  stop: () => void;
  requestResync: () => void;
}

export interface UseRoomReturn {
  room: AudioRoomState | null;
  participants: AudioParticipant[];
  localParticipant: AudioParticipant | null;
  isHost: boolean;
  isAdmin: boolean;
  isConnected: boolean;
  syncStatus: SyncStatus;
  error: AudioError | null;
  createRoom: (input: CreateRoomInput) => Promise<string>;
  joinRoom: (roomId: string, password?: string) => Promise<void>;
  leaveRoom: () => void;
  loadTrack: (trackId: string) => void;
  play: (position: number) => void;
  pause: (position: number) => void;
  seek: (position: number) => void;
  kickUser: (socketId: string) => void;
  banUser: (socketId: string) => void;
  promoteUser: (socketId: string) => void;
  clearError: () => void;
}

export interface UseTrackLibraryReturn {
  tracks: AudioTrack[];
  isLoading: boolean;
  error: Error | null;
  fetchTracks: (params?: { page?: number; pageSize?: number; q?: string }) => Promise<void>;
  searchTracks: (query: string) => Promise<void>;
  uploadTrack: (input: UploadTrackInput) => Promise<AudioTrack>;
  deleteTrack: (trackId: string) => Promise<void>;
  getWaveform: (track: AudioTrack) => Promise<WaveformData>;
}