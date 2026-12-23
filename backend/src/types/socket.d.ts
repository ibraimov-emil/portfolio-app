import 'socket.io';

declare module 'socket.io' {
  interface Socket {
    data: {
      userId?: string;
      userName?: string;
      isAuthenticated: boolean;
      audioRooms: Set<string>;
    };
  }
}

// Audio event types for backend
export interface AudioTrackInfo {
  id: string;
  documentId?: string;
  title: string;
  artist?: string;
  album?: string;
  cover?: { url: string } | null;
  duration: number;
  audioFile: { url: string };
  waveformData?: { peaks: number[]; sampleRate: number } | null;
}

export interface AudioParticipant {
  socketId: string;
  userId?: string;
  guestId?: string;
  displayName: string;
  role: 'host' | 'admin' | 'listener';
  joinedAt: number;
  latencyMs: number;
}

export interface AudioRoomState {
  id: string;
  name: string;
  slug: string;
  isPublic: boolean;
  passwordHash?: string;
  maxUsers: number;
  hostSocketId: string;
  participants: Map<string, AudioParticipant>;
  currentTrack: AudioTrackInfo | null;
  currentPosition: number;
  isPlaying: boolean;
  settings: {
    allowChat: boolean;
    allowTrackVote: boolean;
    requireAuth: boolean;
  };
  createdAt: number;
}

export type AudioRoomStateForClient = Omit<AudioRoomState, 'passwordHash' | 'participants'> & {
  participants: AudioParticipant[];
  userCount: number;
  userRole: 'host' | 'admin' | 'listener' | 'none';
};

export interface AudioSyncPayload {
  position: number;
  serverTime: number;
  initiator: string;
}

export interface AudioTrackChangePayload {
  track: AudioTrackInfo;
  position: number;
  serverTime: number;
}