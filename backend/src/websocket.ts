import type { Server as HTTPServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { verify } from 'jsonwebtoken';
import crypto from 'crypto';

// ============================================================================
// CHAT TYPES (existing)
// ============================================================================
interface ChatMessage {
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

// ============================================================================
// AUDIO TYPES (new)
// ============================================================================
interface AudioTrackInfo {
  id: string;
  documentId?: string;
  title: string;
  artist?: string;
  album?: string;
  cover?: { url: string } | null;
  duration: number;
  audioFile: { url: string };
  waveformData?: { peaks: number[]; sampleRate: number } | null;
  source?: 'library' | 'user_upload';
  mimeType?: string;
}

interface AudioParticipant {
  socketId: string;
  userId?: string;
  guestId?: string;
  displayName: string;
  role: 'host' | 'admin' | 'listener';
  joinedAt: number;
  latencyMs: number;
}

interface AudioRoomState {
  /** Canonical key used by the in-memory map (room slug when available). */
  id: string;
  /** Strapi documentId, used for persistence. */
  documentId: string;
  name: string;
  slug: string;
  isPublic: boolean;
  passwordHash?: string | null;
  maxUsers: number;
  hostSocketId: string;
  participants: Map<string, AudioParticipant>;
  currentTrack: AudioTrackInfo | null;
  currentPosition: number;
  isPlaying: boolean;
  /** Server timestamp (ms) at which `currentPosition` was captured. */
  syncAnchorTime: number;
  settings: {
    allowChat: boolean;
    allowTrackVote: boolean;
    requireAuth: boolean;
  };
  bannedUserIds: Set<string>;
  createdAt: number;
}

interface AudioSyncPayload {
  position: number;
  serverTime: number;
  initiator: string;
}

interface AudioTrackChangePayload {
  track: AudioTrackInfo;
  position: number;
  serverTime: number;
}

// ============================================================================
// SOCKET EVENT INTERFACES
// ============================================================================
interface ServerToClientEvents {
  // Chat events
  message: (message: ChatMessage) => void;
  'previous-messages': (messages: ChatMessage[]) => void;
  'user-typing': (data: { userName: string }) => void;

  // Audio events
  'audio-room-state': (state: AudioRoomStateForClient) => void;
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

interface ClientToServerEvents {
  // Chat events
  'join-room': (data: { room: string; userName: string; isAuthenticated: boolean }) => void;
  'leave-room': (data: { room: string }) => void;
  'send-message': (data: {
    text: string;
    room: string;
    sender: { name: string; isAuthenticated: boolean };
  }) => void;
  typing: (data: { room: string; userName: string }) => void;

  // Audio events
  'audio-ping': (ack?: (serverTime: number) => void) => void;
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

interface InterServerEvents {
  ping: () => void;
}

interface SocketData {
  userId?: string;
  userName?: string;
  isAuthenticated: boolean;
  audioRooms: Set<string>; // canonical audio room keys this socket is in
}

// Client-safe room state (no sensitive data)
type AudioRoomStateForClient = Omit<
  AudioRoomState,
  'passwordHash' | 'participants' | 'documentId' | 'bannedUserIds' | 'syncAnchorTime'
> & {
  participants: AudioParticipant[];
  userCount: number;
  userRole: 'host' | 'admin' | 'listener' | 'none';
  serverTime: number;
};

type AudioIO = SocketIOServer<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

type AudioSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

// In-memory storage for audio rooms
const audioRooms = new Map<string, AudioRoomState>();

// When a host starts playback/seek while playing, the server schedules the
// change slightly in the future so every client can line it up precisely.
const PLAY_LEAD_MS = 300;

const MAX_TRACK_DURATION_FALLBACK = 24 * 60 * 60;

// ============================================================================
// HELPERS
// ============================================================================
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function verifyPassword(password: string, hash: string): boolean {
  const a = Buffer.from(hashPassword(password), 'utf8');
  const b = Buffer.from(hash, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a as any, b as any);
}

function getUserRole(
  room: AudioRoomState,
  socketId: string,
): 'host' | 'admin' | 'listener' | 'none' {
  const participant = room.participants.get(socketId);
  if (!participant) return 'none';
  return participant.role;
}

function isHostOrAdmin(room: AudioRoomState, socketId: string): boolean {
  const role = getUserRole(room, socketId);
  return role === 'host' || role === 'admin';
}

function isHost(room: AudioRoomState, socketId: string): boolean {
  return getUserRole(room, socketId) === 'host';
}

/** Resolve a room by canonical key, slug, or documentId. */
function findRoom(roomId: string): AudioRoomState | undefined {
  if (!roomId) return undefined;
  const direct = audioRooms.get(roomId);
  if (direct) return direct;
  for (const room of audioRooms.values()) {
    if (room.documentId === roomId || room.slug === roomId) return room;
  }
  return undefined;
}

function getEffectivePosition(room: AudioRoomState, at = Date.now()): number {
  if (!room.isPlaying || !room.currentTrack) {
    return room.currentPosition;
  }
  const elapsedMs = Math.max(0, at - room.syncAnchorTime);
  return room.currentPosition + elapsedMs / 1000;
}

function normalizePosition(position: unknown, track: AudioTrackInfo | null): number {
  const num = Number(position);
  if (!Number.isFinite(num) || num < 0) return 0;
  const max = track?.duration && track.duration > 0
    ? track.duration
    : MAX_TRACK_DURATION_FALLBACK;
  return Math.min(num, max);
}

function toTrackInfo(track: any): AudioTrackInfo {
  return {
    id: track.id?.toString?.() ?? track.documentId,
    documentId: track.documentId,
    title: track.title,
    artist: track.artist,
    album: track.album,
    cover: track.cover ?? null,
    duration: Number(track.duration) || 0,
    audioFile: track.audioFile ?? { url: '' },
    waveformData: track.waveformData ?? null,
    source: track.source,
    mimeType: track.mimeType,
  };
}

function buildClientState(
  room: AudioRoomState,
  socketId: string,
): AudioRoomStateForClient {
  const now = Date.now();
  const position = normalizePosition(getEffectivePosition(room, now), room.currentTrack);
  const participantsArray = Array.from(room.participants.values()).map((p) => ({ ...p }));

  return {
    id: room.id,
    name: room.name,
    slug: room.slug,
    isPublic: room.isPublic,
    maxUsers: room.maxUsers,
    hostSocketId: room.hostSocketId,
    participants: participantsArray,
    currentTrack: room.currentTrack,
    currentPosition: position,
    isPlaying: room.isPlaying,
    settings: room.settings,
    createdAt: room.createdAt,
    userCount: room.participants.size,
    userRole: getUserRole(room, socketId),
    serverTime: now,
  };
}

function sendRoomStateTo(server: AudioIO, room: AudioRoomState, socketId: string) {
  const target = server.sockets.sockets.get(socketId);
  if (!target || !room.participants.has(socketId)) return;
  target.emit('audio-room-state', buildClientState(room, socketId));
}

function broadcastRoomState(server: AudioIO, room: AudioRoomState) {
  for (const socketId of room.participants.keys()) {
    sendRoomStateTo(server, room, socketId);
  }
}

function broadcastToRoom(
  server: AudioIO,
  room: AudioRoomState,
  event:
    | 'audio-user-joined'
    | 'audio-user-left'
    | 'audio-sync-play'
    | 'audio-sync-pause'
    | 'audio-sync-seek'
    | 'audio-sync-track-change'
    | 'audio-sync-correction',
  data: any,
  excludeSocketId?: string,
) {
  for (const socketId of room.participants.keys()) {
    if (excludeSocketId && socketId === excludeSocketId) continue;
    const target = server.sockets.sockets.get(socketId);
    if (target) target.emit(event as any, data);
  }
}

function persistRoomUpdate(
  strapi: any,
  room: AudioRoomState,
  data: Record<string, unknown>,
) {
  if (!room.documentId) return;
  const update = async () => {
    await strapi.documents('api::audio-room.audio-room').update({
      documentId: room.documentId,
      data,
    });
  };
  update().catch((err: unknown) => {
    strapi.log.warn(`Could not persist audio room ${room.documentId}: ${err}`);
  });
}

function chooseNextHost(room: AudioRoomState): AudioParticipant | undefined {
  const remaining = Array.from(room.participants.values());
  if (remaining.length === 0) return undefined;
  const admins = remaining.filter((p) => p.role === 'admin');
  const pool = admins.length > 0 ? admins : remaining;
  return pool.sort((a, b) => a.joinedAt - b.joinedAt)[0];
}

function removeParticipant(
  server: AudioIO,
  strapi: any,
  room: AudioRoomState,
  socketId: string,
) {
  const participant = room.participants.get(socketId);
  if (!participant) return;

  const userName = participant.displayName;
  room.participants.delete(socketId);

  const targetSocket = server.sockets.sockets.get(socketId);
  if (targetSocket) {
    targetSocket.data.audioRooms?.delete(room.id);
    targetSocket.leave(`audio-${room.id}`);
  }

  broadcastToRoom(
    server,
    room,
    'audio-user-left',
    { socketId, userName },
    socketId,
  );

  if (room.hostSocketId === socketId || participant.role === 'host') {
    const nextHost = chooseNextHost(room);
    if (nextHost) {
      nextHost.role = 'host';
      room.hostSocketId = nextHost.socketId;
      broadcastRoomState(server, room);
      return;
    }

    room.hostSocketId = '';

    if (room.participants.size === 0) {
      const now = Date.now();
      if (room.isPlaying) {
        room.currentPosition = normalizePosition(
          getEffectivePosition(room, now),
          room.currentTrack,
        );
        room.isPlaying = false;
        room.syncAnchorTime = now;
        persistRoomUpdate(strapi, room, {
          currentPosition: room.currentPosition,
          isPlaying: false,
        });
      }
      setTimeout(() => {
        if (audioRooms.get(room.id) === room && room.participants.size === 0) {
          audioRooms.delete(room.id);
        }
      }, 60_000);
    }
  }
}

export default (strapi: any) => {
  const httpServer = strapi.server.httpServer as HTTPServer;

  const io = new SocketIOServer<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  const server: AudioIO = io;

  // Periodic drift correction broadcast (every 5 seconds).
  const correctionTimer = setInterval(() => {
    const now = Date.now();
    audioRooms.forEach((room) => {
      if (!room.isPlaying || !room.currentTrack) return;

      const position = getEffectivePosition(room, now);
      const duration = Number(room.currentTrack.duration) || 0;

      if (duration > 0 && position >= duration) {
        // Track finished on the server timeline.
        room.currentPosition = duration;
        room.isPlaying = false;
        room.syncAnchorTime = now;
        broadcastToRoom(server, room, 'audio-sync-pause', {
          position: duration,
          serverTime: now,
          initiator: 'server',
        });
        persistRoomUpdate(strapi, room, {
          currentPosition: duration,
          isPlaying: false,
        });
        return;
      }

      broadcastToRoom(server, room, 'audio-sync-correction', {
        position: normalizePosition(position, room.currentTrack),
        serverTime: now,
        initiator: 'server',
      });
    });
  }, 5000);
  (correctionTimer as any).unref?.();

  // Middleware to authenticate socket connections
  server.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (token) {
        try {
          const jwtSecret = strapi.config.get('plugin.users-permissions.jwtSecret') as string;
          const decoded = verify(token, jwtSecret) as { id: string | number };

          const user = await strapi.entityService.findOne(
            'plugin::users-permissions.user',
            decoded.id,
            {
              fields: ['id', 'username', 'email'],
            },
          );

          if (user) {
            socket.data.userId = String((user as any).id);
            socket.data.userName = (user as any).username;
            socket.data.isAuthenticated = true;
          }
        } catch (error) {
          strapi.log.warn(`Invalid JWT token: ${error}`);
          socket.data.isAuthenticated = false;
        }
      } else {
        socket.data.isAuthenticated = false;
      }

      socket.data.audioRooms = new Set();
      next();
    } catch (error) {
      strapi.log.error(`Socket authentication error: ${error}`);
      next(error as Error);
    }
  });

  server.on('connection', (socket: AudioSocket) => {
    strapi.log.info(`Client connected: ${socket.id}`);

    // ======================================================================
    // CHAT HANDLERS (existing)
    // ======================================================================
    socket.on('join-room', async ({ room, userName, isAuthenticated }) => {
      strapi.log.info(`User ${userName} joining chat room: ${room}`);

      if (!socket.data.userName) {
        socket.data.userName = userName;
      }
      socket.data.isAuthenticated = isAuthenticated;
      socket.join(room);

      try {
        const dbMessages: any[] = await strapi.entityService.findMany(
          'api::chat-message.chat-message',
          {
            filters: { room },
            sort: { createdAt: 'asc' },
            limit: 100,
            populate: ['user'],
          },
        );

        const previousMessages: ChatMessage[] = dbMessages.map((msg: any) => ({
          id: msg.documentId || String(msg.id),
          text: msg.text,
          sender: {
            id: msg.senderId || 'system',
            name: msg.senderName,
            isAuthenticated: msg.isAuthenticated,
          },
          timestamp: new Date(msg.createdAt),
          room: msg.room,
        }));

        socket.emit('previous-messages', previousMessages);

        const joinMessage: ChatMessage = {
          id: `${Date.now()}-${socket.id}`,
          text: `${userName} joined the chat`,
          sender: { id: 'system', name: 'System', isAuthenticated: true },
          timestamp: new Date(),
          room,
        };

        server.to(room).emit('message', joinMessage);

        await strapi.entityService.create('api::chat-message.chat-message', {
          data: {
            text: joinMessage.text,
            room,
            senderName: 'System',
            senderId: 'system',
            isAuthenticated: true,
            isSystemMessage: true,
          },
        });
      } catch (error) {
        strapi.log.error(`Error loading messages: ${error}`);
        socket.emit('previous-messages', []);
      }
    });

    socket.on('leave-room', async ({ room }) => {
      strapi.log.info(`User leaving chat room: ${room}`);
      socket.leave(room);

      const leaveMessage: ChatMessage = {
        id: `${Date.now()}-${socket.id}`,
        text: `${socket.data.userName || 'A user'} left the chat`,
        sender: { id: 'system', name: 'System', isAuthenticated: true },
        timestamp: new Date(),
        room,
      };

      server.to(room).emit('message', leaveMessage);

      try {
        await strapi.entityService.create('api::chat-message.chat-message', {
          data: {
            text: leaveMessage.text,
            room,
            senderName: 'System',
            senderId: 'system',
            isAuthenticated: true,
            isSystemMessage: true,
          },
        });
      } catch (error) {
        strapi.log.error(`Error saving leave message: ${error}`);
      }
    });

    socket.on('send-message', async ({ text, room, sender }) => {
      strapi.log.info(`Message in room ${room}: ${text}`);

      const message: ChatMessage = {
        id: `${Date.now()}-${socket.id}`,
        text,
        sender: {
          id: socket.data.userId || socket.id,
          name: sender.name,
          isAuthenticated: socket.data.isAuthenticated,
        },
        timestamp: new Date(),
        room,
      };

      server.to(room).emit('message', message);

      try {
        await strapi.entityService.create('api::chat-message.chat-message', {
          data: {
            text: message.text,
            room,
            senderName: message.sender.name,
            senderId: message.sender.id,
            isAuthenticated: message.sender.isAuthenticated,
            isSystemMessage: false,
            user: socket.data.userId ? parseInt(socket.data.userId, 10) : null,
          },
        });
      } catch (error) {
        strapi.log.error(`Error saving message: ${error}`);
      }
    });

    socket.on('typing', ({ room, userName }) => {
      socket.to(room).emit('user-typing', { userName });
    });

    // ======================================================================
    // AUDIO HANDLERS (new)
    // ======================================================================

    // Ping for clock synchronization (NTP-style). Responds via the ack
    // callback (and via `audio-pong` for backwards compatibility).
    socket.on('audio-ping', (ack?: (serverTime: number) => void) => {
      const serverTime = Date.now();
      if (typeof ack === 'function') {
        ack(serverTime);
      }
      socket.emit('audio-pong', { serverTime, clientSent: 0 });
    });

    // Join audio room
    socket.on('audio-join-room', async ({ roomId, password, userName, isGuest }) => {
      strapi.log.info(`User ${userName} joining audio room: ${roomId}`);

      try {
        const or: Array<Record<string, unknown>> = [
          { slug: String(roomId) },
          { documentId: String(roomId) },
        ];
        if (/^\d+$/.test(String(roomId))) {
          or.push({ id: Number(roomId) });
        }

        const rooms: any[] = await strapi.entityService.findMany(
          'api::audio-room.audio-room',
          {
            filters: { $or: or },
            populate: {
              currentTrack: { populate: ['audioFile', 'cover'] },
              host: true,
              admins: true,
              bannedUsers: true,
            },
            limit: 1,
          },
        );

        if (!rooms.length) {
          socket.emit('audio-error', { code: 'ROOM_NOT_FOUND', message: 'Room not found' });
          return;
        }

        const roomData = rooms[0];
        const roomKey: string = roomData.slug || roomData.documentId || String(roomData.id);

        // Check password for private rooms
        if (!roomData.isPublic) {
          if (!roomData.passwordHash) {
            socket.emit('audio-error', {
              code: 'INVALID_PASSWORD',
              message: 'Room password is not configured',
            });
            return;
          }
          if (!password || !verifyPassword(password, roomData.passwordHash)) {
            socket.emit('audio-error', {
              code: 'INVALID_PASSWORD',
              message: 'Invalid room password',
            });
            return;
          }
        }

        const hostUserId = roomData.host?.id ? String(roomData.host.id) : undefined;
        const adminIds: string[] = (roomData.admins || [])
          .map((u: any) => (u?.id != null ? String(u.id) : ''))
          .filter(Boolean);
        const bannedUserIds: string[] = (roomData.bannedUsers || [])
          .map((u: any) => (u?.id != null ? String(u.id) : ''))
          .filter(Boolean);

        const existingRoom = audioRooms.get(roomKey);

        if (
          socket.data.userId &&
          (bannedUserIds.includes(socket.data.userId) ||
            existingRoom?.bannedUserIds.has(socket.data.userId))
        ) {
          socket.emit('audio-error', {
            code: 'BANNED',
            message: 'You are banned from this room',
          });
          return;
        }

        // If the same socket re-joins the same room, drop its previous entry.
        if (existingRoom?.participants.has(socket.id)) {
          existingRoom.participants.delete(socket.id);
          socket.data.audioRooms.delete(roomKey);
        }

        // Check max users
        if (existingRoom && existingRoom.participants.size >= Number(roomData.maxUsers || 50)) {
          socket.emit('audio-error', { code: 'ROOM_FULL', message: 'Room is full' });
          return;
        }

        // Auth check
        const settings = {
          allowChat: true,
          allowTrackVote: false,
          requireAuth: false,
          ...(roomData.settings && typeof roomData.settings === 'object'
            ? roomData.settings
            : {}),
        };
        if (settings.requireAuth && !socket.data.isAuthenticated) {
          socket.emit('audio-error', {
            code: 'AUTH_REQUIRED',
            message: 'Authentication required',
          });
          return;
        }

        // Leave other audio rooms first.
        for (const otherRoomId of Array.from(socket.data.audioRooms || [])) {
          if (otherRoomId === roomKey) continue;
          const otherRoom = audioRooms.get(otherRoomId);
          if (otherRoom) removeParticipant(server, strapi, otherRoom, socket.id);
        }

        // Get or create in-memory room state
        let roomState = audioRooms.get(roomKey);
        if (!roomState) {
          const now = Date.now();
          roomState = {
            id: roomKey,
            documentId: roomData.documentId || String(roomData.id),
            name: roomData.name,
            slug: roomData.slug || roomKey,
            isPublic: Boolean(roomData.isPublic),
            passwordHash: roomData.passwordHash ?? null,
            maxUsers: Number(roomData.maxUsers) || 50,
            hostSocketId: '',
            participants: new Map(),
            currentTrack: roomData.currentTrack
              ? toTrackInfo(roomData.currentTrack)
              : null,
            currentPosition: Number(roomData.currentPosition) || 0,
            isPlaying: false,
            syncAnchorTime: now,
            settings,
            bannedUserIds: new Set(bannedUserIds),
            createdAt: now,
          };
          audioRooms.set(roomKey, roomState);
        }

        // Determine role
        let role: 'host' | 'admin' | 'listener' = 'listener';

        if (hostUserId && socket.data.userId === hostUserId) {
          role = 'host';
        } else if (socket.data.userId && adminIds.includes(socket.data.userId)) {
          role = 'admin';
        } else if (!hostUserId) {
          const hasActiveHost = Boolean(
            roomState.hostSocketId && roomState.participants.has(roomState.hostSocketId),
          );
          if (!hasActiveHost) {
            role = 'host';
          }
        }

        if (role === 'host') {
          if (roomState.hostSocketId && roomState.hostSocketId !== socket.id) {
            const previousHost = roomState.participants.get(roomState.hostSocketId);
            if (previousHost) previousHost.role = 'admin';
          }
          roomState.hostSocketId = socket.id;
        }

        const displayName =
          String(userName || socket.data.userName || 'Guest').trim().slice(0, 40) ||
          'Guest';

        const participant: AudioParticipant = {
          socketId: socket.id,
          userId: socket.data.userId,
          guestId: isGuest ? `guest-${socket.id.slice(0, 8)}` : undefined,
          displayName,
          role,
          joinedAt: Date.now(),
          latencyMs: 0,
        };

        roomState.participants.set(socket.id, participant);
        socket.data.audioRooms.add(roomKey);
        socket.join(`audio-${roomKey}`);

        // Send full state to everyone (including the joining socket).
        broadcastRoomState(server, roomState);

        // Notify others
        broadcastToRoom(server, roomState, 'audio-user-joined', participant, socket.id);

        strapi.log.info(`User ${displayName} joined audio room ${roomKey} as ${role}`);
      } catch (error) {
        strapi.log.error(`Error joining audio room: ${error}`);
        socket.emit('audio-error', { code: 'SERVER_ERROR', message: 'Failed to join room' });
      }
    });

    // Leave audio room
    socket.on('audio-leave-room', ({ roomId }) => {
      const room = findRoom(roomId);
      if (!room) return;
      strapi.log.info(`User leaving audio room: ${room.id}`);
      removeParticipant(server, strapi, room, socket.id);
    });

    // Host: Play
    socket.on('audio-host-play', ({ roomId, position }) => {
      const room = findRoom(roomId);
      if (!room) return;

      if (!isHostOrAdmin(room, socket.id)) {
        socket.emit('audio-error', {
          code: 'NOT_AUTHORIZED',
          message: 'Only host/admin can control playback',
        });
        return;
      }

      const now = Date.now();
      const pos = normalizePosition(position, room.currentTrack);
      const startAt = now + PLAY_LEAD_MS;

      room.currentPosition = pos;
      room.isPlaying = true;
      room.syncAnchorTime = startAt;

      persistRoomUpdate(strapi, room, { currentPosition: pos, isPlaying: true });

      broadcastToRoom(server, room, 'audio-sync-play', {
        position: pos,
        serverTime: startAt,
        initiator: socket.id,
      });
    });

    // Host: Pause
    socket.on('audio-host-pause', ({ roomId, position }) => {
      const room = findRoom(roomId);
      if (!room) return;

      if (!isHostOrAdmin(room, socket.id)) {
        socket.emit('audio-error', {
          code: 'NOT_AUTHORIZED',
          message: 'Only host/admin can control playback',
        });
        return;
      }

      const now = Date.now();
      const pos = normalizePosition(position, room.currentTrack);

      room.currentPosition = pos;
      room.isPlaying = false;
      room.syncAnchorTime = now;

      persistRoomUpdate(strapi, room, { currentPosition: pos, isPlaying: false });

      broadcastToRoom(server, room, 'audio-sync-pause', {
        position: pos,
        serverTime: now,
        initiator: socket.id,
      });
    });

    // Host: Seek
    socket.on('audio-host-seek', ({ roomId, position }) => {
      const room = findRoom(roomId);
      if (!room) return;

      if (!isHostOrAdmin(room, socket.id)) {
        socket.emit('audio-error', {
          code: 'NOT_AUTHORIZED',
          message: 'Only host/admin can control playback',
        });
        return;
      }

      const now = Date.now();
      const pos = normalizePosition(position, room.currentTrack);

      room.currentPosition = pos;

      let eventServerTime = now;
      if (room.isPlaying) {
        // Reschedule the playing source at a common future moment.
        eventServerTime = now + PLAY_LEAD_MS;
        room.syncAnchorTime = eventServerTime;
      } else {
        room.syncAnchorTime = now;
      }

      persistRoomUpdate(strapi, room, { currentPosition: pos });

      broadcastToRoom(server, room, 'audio-sync-seek', {
        position: pos,
        serverTime: eventServerTime,
        initiator: socket.id,
      });
    });

    // Host: Load track
    socket.on('audio-host-load-track', async ({ roomId, trackId }) => {
      const room = findRoom(roomId);
      if (!room) return;

      if (!isHostOrAdmin(room, socket.id)) {
        socket.emit('audio-error', {
          code: 'NOT_AUTHORIZED',
          message: 'Only host/admin can change track',
        });
        return;
      }

      try {
        const or: Array<Record<string, unknown>> = [{ documentId: String(trackId) }];
        if (/^\d+$/.test(String(trackId))) {
          or.push({ id: Number(trackId) });
        }

        const tracks: any[] = await strapi.entityService.findMany(
          'api::audio-track.audio-track',
          {
            filters: { $or: or },
            populate: ['cover', 'audioFile'],
            limit: 1,
          },
        );

        if (!tracks.length) {
          socket.emit('audio-error', { code: 'TRACK_NOT_FOUND', message: 'Track not found' });
          return;
        }

        const track = tracks[0];
        const trackInfo = toTrackInfo(track);
        const now = Date.now();

        room.currentTrack = trackInfo;
        room.currentPosition = 0;
        room.isPlaying = false;
        room.syncAnchorTime = now;

        persistRoomUpdate(strapi, room, {
          currentTrack: track.documentId || track.id,
          currentPosition: 0,
          isPlaying: false,
        });

        // Broadcast to everyone including the host so all clients load the
        // track through the same path.
        broadcastToRoom(server, room, 'audio-sync-track-change', {
          track: trackInfo,
          position: 0,
          serverTime: now,
        });
      } catch (error) {
        strapi.log.error(`Error loading track: ${error}`);
        socket.emit('audio-error', { code: 'SERVER_ERROR', message: 'Failed to load track' });
      }
    });

    // Listener requests full sync
    socket.on('audio-request-sync', ({ roomId }) => {
      const room = findRoom(roomId);
      if (!room) return;
      sendRoomStateTo(server, room, socket.id);
    });

    // Host: promote a listener to admin
    socket.on('audio-promote-user', ({ roomId, socketId }) => {
      const room = findRoom(roomId);
      if (!room) return;
      if (!isHost(room, socket.id)) {
        socket.emit('audio-error', {
          code: 'NOT_AUTHORIZED',
          message: 'Only the host can promote listeners',
        });
        return;
      }
      const target = room.participants.get(socketId);
      if (!target || target.role === 'host') return;
      target.role = 'admin';
      broadcastRoomState(server, room);
    });

    // Host: kick a participant
    socket.on('audio-kick-user', ({ roomId, socketId }) => {
      const room = findRoom(roomId);
      if (!room) return;
      if (!isHost(room, socket.id)) {
        socket.emit('audio-error', {
          code: 'NOT_AUTHORIZED',
          message: 'Only the host can kick listeners',
        });
        return;
      }
      if (!socketId || socketId === socket.id) return;
      const target = room.participants.get(socketId);
      if (!target) return;

      const targetSocket = server.sockets.sockets.get(socketId);
      targetSocket?.emit('audio-error', {
        code: 'KICKED',
        message: 'You were removed from the room',
      });
      removeParticipant(server, strapi, room, socketId);
    });

    // Host: ban a participant
    socket.on('audio-ban-user', async ({ roomId, socketId }) => {
      const room = findRoom(roomId);
      if (!room) return;
      if (!isHost(room, socket.id)) {
        socket.emit('audio-error', {
          code: 'NOT_AUTHORIZED',
          message: 'Only the host can ban listeners',
        });
        return;
      }
      if (!socketId || socketId === socket.id) return;
      const target = room.participants.get(socketId);
      if (!target) return;

      if (target.userId) {
        room.bannedUserIds.add(target.userId);
        try {
          await strapi.documents('api::audio-room.audio-room').update({
            documentId: room.documentId,
            data: {
              bannedUsers: { connect: [Number(target.userId)] },
            },
          });
        } catch (error) {
          strapi.log.warn(`Could not persist ban: ${error}`);
        }
      }

      const targetSocket = server.sockets.sockets.get(socketId);
      targetSocket?.emit('audio-error', {
        code: 'BANNED',
        message: 'You are banned from this room',
      });
      removeParticipant(server, strapi, room, socketId);
    });

    // Disconnect cleanup
    socket.on('disconnect', () => {
      strapi.log.info(`Client disconnected: ${socket.id}`);
      for (const roomId of Array.from(socket.data.audioRooms || [])) {
        const room = audioRooms.get(roomId);
        if (!room) continue;
        removeParticipant(server, strapi, room, socket.id);
      }
    });
  });

  strapi.log.info('WebSocket server initialized with Audio support');
  return server;
};
