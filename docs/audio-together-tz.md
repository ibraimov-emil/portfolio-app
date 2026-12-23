# Audio Together — Technical Specification

**Раздел:** Labs → `/practice/audio-together`  
**Тип:** Real-time collaborative web application  
**Стек:** Next.js 16 (App Router) + React 19 + Socket.IO (Strapi backend) + Web Audio API  
**Бэкенд:** Strapi 5 (REST + Socket.IO на существующем HTTP сервере)  
**Деплой:** Vercel (frontend) + Amvera (Strapi + WebSocket)

---

## 1. ПРОДУКТОВАЯ СУТЬ

> **«Choose the music and listen together»** — комната, где несколько пользователей одновременно слушают один и тот же аудиотрек с **фрейм-точной синхронизацией** (≤ 50 мс разброса).

### Ключевые сценарии
| Сценарий | Описание |
|----------|----------|
| **Host создаёт комнату** | Публичная / Приватная (с паролем или без) / Только по ссылке |
| **Гости присоединяются** | По ссылке `/audio-together/r/:roomId` или вводом кода |
| **Выбор трека** | Host загружает свой файл (drag&drop) ИЛИ выбирает из библиотеки |
| **Синхронный старт** | Все слушают **одновременно** — play/pause/seek синхронизированы |
| **Управление** | Только Host (или админы) управляют воспроизведением |
| **Чат в комнате** | Текстовый чат рядом с плеером (v1.1) |

---

## 2. АРХИТЕКТУРА (используем существующий Strapi WebSocket)

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (Next.js)                         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │ Room List   │  │ Audio Player│  │  Sync Engine            │  │
│  │ (Lobby)     │  │ (Web Audio) │◄─┤  • Timestamp sync       │  │
│  └──────┬──────┘  └──────┬──────┘  │  • Latency compensation │  │
│         │                │         │  • Drift correction     │  │
│         └───────┬────────┘         └───────────┬─────────────┘  │
│                 │                              │                │
│                 ▼                              ▼                │
│         ┌─────────────────────────────────────────────────┐    │
│         │           Socket.IO Client (socket.ts)          │    │
│         └──────────────────────────┬──────────────────────┘    │
└────────────────────────────────────┼────────────────────────────┘
                                     │ WebSocket (WSS)
                                     ▼
┌─────────────────────────────────────────────────────────────────┐
│                    STRAPI BACKEND (Socket.IO)                   │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────┐  │
│  │ Room Manager     │  │ Sync Broadcaster │  │ Auth / ACL   │  │
│  │ • create/join    │  │ • play/pause     │  │ • JWT verify │  │
│  │ • password check │  │ • seek           │  │ • rate limit │  │
│  │ • user list      │  │ • track change   │  │ • ban/kick   │  │
│  └──────────────────┘  └──────────────────┘  └──────────────┘  │
│           (extends backend/src/websocket.ts)                    │
└─────────────────────────────────────────────────────────────────┘
                                     │
                    ┌────────────────┴────────────────┐
                    ▼                                 ▼
         ┌──────────────────┐              ┌──────────────────┐
         │   Strapi 5       │              │  Object Storage  │
         │   (REST API)     │              │  (S3 / MinIO)    │
         │ • Rooms metadata │              │ • Uploaded tracks│
         │ • Users / Auth   │              │ • Library tracks │
         │ • Play history   │              │ • Waveforms (JSON)│
         └──────────────────┘              └──────────────────┘
```

---

## 3. ДАТА МОДЕЛЬ (Strapi 5 Collections)

### 3.1 Collection: `audio-room`
```json
{
  "name": "Audio Room",
  "attributes": {
    "slug": { "type": "uid", "targetField": "name", "required": true, "unique": true },
    "name": { "type": "string", "required": true, "minLength": 3, "maxLength": 60 },
    "description": { "type": "text", "maxLength": 500 },
    "isPublic": { "type": "boolean", "default": true },
    "passwordHash": { "type": "string", "private": true },
    "maxUsers": { "type": "integer", "default": 50, "min": 2, "max": 200 },
    "currentTrack": { "type": "relation", "relation": "oneToOne", "target": "api::audio-track.audio-track" },
    "currentPosition": { "type": "float", "default": 0 },
    "isPlaying": { "type": "boolean", "default": false },
    "host": { "type": "relation", "relation": "manyToOne", "target": "plugin::users-permissions.user" },
    "admins": { "type": "relation", "relation": "manyToMany", "target": "plugin::users-permissions.user" },
    "bannedUsers": { "type": "relation", "relation": "manyToMany", "target": "plugin::users-permissions.user" },
    "settings": {
      "type": "json",
      "default": { "allowChat": true, "allowTrackVote": false, "requireAuth": false }
    }
  }
}
```

### 3.2 Collection: `audio-track`
```json
{
  "name": "Audio Track",
  "attributes": {
    "title": { "type": "string", "required": true },
    "artist": { "type": "string" },
    "album": { "type": "string" },
    "cover": { "type": "media", "multiple": false },
    "duration": { "type": "float", "required": true },
    "audioFile": { "type": "media", "multiple": false, "required": true },
    "waveformData": { "type": "json" },
    "source": { "type": "enumeration", "enum": ["library", "user_upload"], "default": "library" },
    "uploadedBy": { "type": "relation", "relation": "manyToOne", "target": "plugin::users-permissions.user" },
    "mimeType": { "type": "string" },
    "size": { "type": "integer" },
    "playCount": { "type": "integer", "default": 0 },
    "tags": { "type": "relation", "relation": "manyToMany", "target": "api::audio-tag.audio-tag" }
  }
}
```

### 3.3 Collection: `audio-tag`
```json
{
  "name": "Audio Tag",
  "attributes": {
    "name": { "type": "string", "unique": true },
    "color": { "type": "string", "regex": "^#[0-9A-Fa-f]{6}$" },
    "category": { "type": "enumeration", "enum": ["genre", "mood", "activity"] }
  }
}
```

### 3.4 Ephemeral Room State (в памяти Socket.IO сервера)
```typescript
interface RoomParticipant {
  socketId: string;
  userId?: string;
  guestId?: string;
  displayName: string;
  role: 'host' | 'admin' | 'listener';
  joinedAt: number;
  latencyMs: number;
  lastSyncedAt: number;
}

interface RoomState {
  id: string;
  name: string;
  isPublic: boolean;
  passwordHash?: string;
  maxUsers: number;
  hostSocketId: string;
  participants: Map<string, RoomParticipant>;
  currentTrack: TrackInfo | null;
  currentPosition: number;
  isPlaying: boolean;
  serverTimeOffset: number; // для синхронизации часов
}
```

---

## 4. СИНХРОНИЗАЦИЯ АУДИО (Core Algorithm)

### 4.1 Принцип: **Server-Authoritative Timestamp Sync**

```
Client A (Host)                    Server                        Client B (Listener)
     │                               │                                │
     ├─ host-play(at=12.345) ───────►│                                │
     │                               ├─ broadcast {cmd:'sync-play',  │
     │                               │   serverTime: 1703123456789, │
     │                               │   position: 12.345} ───────►│
     │                               │                                ├─ schedulePlay(12.345 + offset)
     │                               │                                │
     ├─ host-seek(45.100) ──────────►│                                │
     │                               ├─ broadcast {cmd:'sync-seek',  │
     │                               │   serverTime: 1703123457100, │
     │                               │   position: 45.100} ───────►│
     │                               │                                ├─ scheduleSeek(45.100 + offset)
```

### 4.2 Клиентский Sync Engine (`hooks/use-audio-sync.ts`)

```typescript
class AudioSyncEngine {
  private audioCtx: AudioContext;
  private sourceNode: AudioBufferSourceNode | null = null;
  private gainNode: GainNode;
  private serverOffset = 0;      // serverTime - localTime (ms)
  private rttHistory: number[] = [];
  
  // 1. Измерение offset при подключении (NTP-style)
  async calibrate(): Promise<void> {
    const samples = [];
    for (let i = 0; i < 5; i++) {
      const t0 = performance.now();
      const serverTime = await this.socket.emitWithAck('audio-ping');
      const t1 = performance.now();
      const rtt = t1 - t0;
      const offset = serverTime - (t0 + rtt / 2);
      samples.push({ offset, rtt });
    }
    this.serverOffset = median(samples.map(s => s.offset));
    this.rttHistory = samples.map(s => s.rtt);
  }

  // 2. Планирование воспроизведения с компенсацией
  schedulePlay(serverPosition: number, serverTimestamp: number): void {
    const localTargetTime = serverTimestamp - this.serverOffset;
    const delay = Math.max(0, localTargetTime - performance.now());
    this.sourceNode?.start(this.audioCtx.currentTime + delay / 1000, serverPosition);
  }

  // 3. Drift correction каждые 5 сек
  startDriftCorrection(): void {
    setInterval(() => {
      const expectedPos = this.getSyncedPosition();
      const actualPos = this.sourceNode?.playbackTime || 0;
      const drift = actualPos - expectedPos;
      if (Math.abs(drift) > 0.05) this.resync(expectedPos);
    }, 5000);
  }
}
```

### 4.3 Socket.IO Events (расширение существующего websocket.ts)

```typescript
// Client -> Server (добавить в ClientToServerEvents)
'audio-ping': () => number;                                    // для калибровки
'audio-join-room': { roomId: string; password?: string; userName: string } => void;
'audio-leave-room': { roomId: string } => void;
'audio-host-play': { roomId: string; position: number; serverTime: number } => void;    // только host
'audio-host-pause': { roomId: string; position: number; serverTime: number } => void;   // только host
'audio-host-seek': { roomId: string; position: number; serverTime: number } => void;    // только host
'audio-host-load-track': { roomId: string; trackId: string; serverTime: number } => void; // только host
'audio-request-sync': { roomId: string } => void;               // listener запрашивает sync

// Server -> Client (добавить в ServerToClientEvents)
'audio-room-state': RoomState;                    // при join
'audio-user-joined': ParticipantInfo;
'audio-user-left': { socketId: string; userName: string };
'audio-sync-play': { position: number; serverTime: number; initiator: string };
'audio-sync-pause': { position: number; serverTime: number };
'audio-sync-seek': { position: number; serverTime: number };
'audio-sync-track-change': { track: TrackInfo; position: 0; serverTime: number };
'audio-sync-correction': { position: number; serverTime: number };
'audio-pong': { serverTime: number; clientSent: number };
'audio-error': { code: string; message: string };
```

---

## 5. FRONTEND СТРУКТУРА (Next.js App Router)

```
client/
├── app/(main)/practice/audio-together/
│   ├── layout.tsx              # metadata, JsonLd, WebApplication schema
│   ├── page.tsx                # Lobby: список комнат, создание, вход по коду
│   ├── r/
│   │   └── [roomId]/
│   │       ├── page.tsx        # Комната: плеер + участники + чат
│   │       └── layout.tsx      # проверка пароля, редиректы
│   └── _components/
│       ├── audio-player.tsx    # Web Audio API wrapper
│       ├── waveform.tsx        # Canvas visualization
│       ├── room-header.tsx     # название, код, копировать ссылку
│       ├── participants-panel.tsx
│       ├── track-selector.tsx  # library tabs + upload zone
│       ├── sync-status.tsx     # индикатор синхронизации (🟢/🟡/🔴)
│       └── chat-panel.tsx      # опционально (v1.1)
├── components/features/audio-together/
│   ├── use-audio-sync.ts       # SyncEngine hook
│   ├── use-room.ts             # room state + socket events
│   └── use-track-library.ts    # library fetching + upload
├── lib/
│   ├── audio-utils.ts          # decodeAudioData, waveform generation
│   └── socket.ts               # расширить для audio namespace
├── hooks/
│   ├── use-audio-sync.ts
│   └── use-room.ts
└── types/
    └── audio.ts                # типы Room, Track, Participant, SyncMessage
```

---

## 6. AUDIO PLAYER IMPLEMENTATION (Web Audio API)

### 6.1 Почему не `<audio>` tag?
| `<audio>` | Web Audio API |
|-----------|---------------|
| Нет sample-accurate scheduling | `start(when, offset)` — точность до семпла |
| Нет crossfade / gain control | `GainNode`, `AnalyserNode`, `BiquadFilterNode` |
| Нет waveform extraction | `OfflineAudioContext` для превью |
| Плохая синхронизация | Полный контроль тайминга |

### 6.2 Player Architecture
```typescript
// components/features/audio-together/audio-player.tsx

interface AudioPlayerState {
  status: 'idle' | 'loading' | 'ready' | 'playing' | 'paused' | 'error';
  duration: number;
  currentTime: number;
  buffered: TimeRanges;
  volume: number;        // 0..1
  playbackRate: number;  // 0.5..2
}

class WebAudioPlayer {
  private ctx: AudioContext;
  private source: AudioBufferSourceNode | null = null;
  private gain: GainNode;
  private analyser: AnalyserNode;
  private buffer: AudioBuffer | null = null;
  private startOffset = 0;
  private startTime = 0;
  private pausedAt = 0;
  
  async load(url: string): Promise<void> {
    const resp = await fetch(url);
    const arrayBuffer = await resp.arrayBuffer();
    this.buffer = await this.ctx.decodeAudioData(arrayBuffer);
  }
  
  play(from: number = 0): void {
    this.stop();
    this.source = this.ctx.createBufferSource();
    this.source.buffer = this.buffer!;
    this.source.connect(this.analyser).connect(this.gain).connect(this.ctx.destination);
    this.startOffset = from;
    this.startTime = this.ctx.currentTime;
    this.source.start(0, from);
    this.source.onended = () => this.onEnded();
  }
  
  pause(): number {
    if (!this.source) return this.pausedAt;
    this.pausedAt = this.ctx.currentTime - this.startTime + this.startOffset;
    this.source.stop();
    this.source = null;
    return this.pausedAt;
  }
  
  seek(pos: number): void {
    const wasPlaying = !!this.source;
    this.stop();
    if (wasPlaying) this.play(pos);
    else this.pausedAt = pos;
  }
  
  getCurrentTime(): number {
    if (this.source) return this.ctx.currentTime - this.startTime + this.startOffset;
    return this.pausedAt;
  }
  
  getWaveformData(): Float32Array { /* analyser.getFloatTimeDomainData */ }
  getFrequencyData(): Uint8Array { /* analyser.getByteFrequencyData */ }
}
```

### 6.3 Waveform Generation (OfflineAudioContext)
```typescript
// lib/audio-utils.ts

export async function generateWaveform(
  audioBuffer: AudioBuffer,
  samplesPerPixel: number = 512
): Promise<number[]> {
  const offlineCtx = new OfflineAudioContext(1, audioBuffer.duration * audioBuffer.sampleRate, audioBuffer.sampleRate);
  const source = offlineCtx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(offlineCtx.destination);
  source.start(0);
  const rendered = await offlineCtx.startRendering();
  const channelData = rendered.getChannelData(0);
  const peaks: number[] = [];
  for (let i = 0; i < channelData.length; i += samplesPerPixel) {
    const chunk = channelData.slice(i, i + samplesPerPixel);
    peaks.push(Math.max(...chunk.map(Math.abs)));
  }
  return peaks;
}

export function normalizeWaveform(peaks: number[]): number[] {
  const max = Math.max(...peaks) || 1;
  return peaks.map(p => p / max);
}
```

---

## 7. ROOM FLOW & STATE MACHINE

```
┌─────────┐     create/join      ┌─────────┐    host loads track    ┌──────────┐
│  LOBBY  │ ──────────────────► │  IDLE   │ ─────────────────────► │  READY   │
└─────────┘                       └─────────┘                       └────┬─────┘
      ▲                                    │                              │
      │                                    │ host play                    │ host play
      │                                    ▼                              ▼
      │                            ┌─────────────┐                ┌──────────────┐
      └───────────────────────────│   PLAYING   │ ◄──────────────│   SYNCING    │
                                   └─────────────┘   drift fix    └──────────────┘
                                         │  ▲
                    host pause/seek      │  │ host pause/seek
                                         ▼  │
                                   ┌─────────────┐
                                   │   PAUSED    │
                                   └─────────────┘
```

---

## 8. БЕЗОПАСНОСТЬ И ПРАВА

| Действие | Кто может | Проверка |
|----------|-----------|----------|
| Создать комнату | Авторизованные + Гости | Rate limit: 5/мин |
| Загрузить трек | Host, Admin | File type/size validation |
| Play/Pause/Seek | Host, Admin | Socket middleware `requireRole('host')` |
| Сменить трек | Host, Admin | — |
| Кик/Бан | Host | — |
| Чат | Все (если `allowChat: true`) | Sanitize HTML |

---

## 9. BACKEND РАСШИРЕНИЕ (Strapi websocket.ts)

Добавить в `backend/src/websocket.ts`:
1. Новые типы событий в `ClientToServerEvents` / `ServerToClientEvents`
2. `audioRooms` Map для хранения состояния комнат в памяти
3. Хендлеры: `audio-join-room`, `audio-host-play`, `audio-host-pause`, `audio-host-seek`, `audio-host-load-track`, `audio-ping`
4. Middleware проверки роли host/admin
5. Периодическая рассылка `audio-sync-correction` для drift fix

---

## 10. UI/UX ТРЕБОВАНИЯ

### 10.1 Страницы
| Route | Назначение |
|-------|------------|
| `/practice/audio-together` | Lobby: RoomGrid, CreateRoomModal, JoinByCodeModal |
| `/practice/audio-together/r/:roomId` | Комната: AudioPlayer, Waveform, Participants, TrackSelector |

### 10.2 Audio Player UI
```
┌─────────────────────────────────────────────────────────────┐
│ 🎵  Track Title                    Artist - Album    3:45  │
├─────────────────────────────────────────────────────────────┤
│ ████████████████████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │  ← Waveform (canvas)
│    ▲                                                         │     с курсором позиции
│ 1:23 / 3:45                                                  │
├─────────────────────────────────────────────────────────────┤
│ ⏮  ⏸  ⏭    🔊████░░░░    1.0x    🔄  📋  💬  👥 4/50  🟢  │  ← Controls
└─────────────────────────────────────────────────────────────┘
```

### 10.3 Responsive
- **≥1280px**: 3-колонки (Participants | Player+Waveform | Chat/Tracks)
- **768–1279px**: 2-колонки (Player | Participants+Chat табами)
- **<768px**: табы снизу: 🎵 Player | 👥 People | 💬 Chat | 📁 Tracks

### 10.4 Film Themes Support
- CSS variables через `data-film="pirates|hogwarts"`
- Waveform цвет: `var(--film-accent)` / `var(--film-muted)`

---

## 11. SEO & МЕТАДАННЫЕ

### 11.1 Добавить в `lib/site.ts`
```typescript
export type PracticeSeoKey = "marketplace" | "rtk" | "tanstack" | "chat" | "ai-chat" | "audio-together";

export const PRACTICE_SEO: Record<PracticeSeoKey, SeoCopy & { path: string }> = {
  "audio-together": {
    title: "Audio Together",
    description: "Real-time collaborative music listening: create rooms, invite friends, upload tracks or pick from library, and listen in perfect sync across devices.",
    path: "/practice/audio-together",
  },
};

export const SITEMAP_ROUTES = [
  // ... existing
  { path: "/practice/audio-together", priority: 0.6, changeFrequency: "monthly" },
];
```

### 11.2 JSON-LD (WebApplication)
```typescript
webApplicationSchema({
  name: "Audio Together",
  description: "Real-time collaborative music listening rooms with frame-accurate sync.",
  path: "/practice/audio-together",
  genre: "MusicApplication",
  features: ["Real-time synchronized playback", "Public and private rooms", "Custom track upload", "Curated music library", "Web Audio API visualization"]
})
```

### 11.3 i18n keys (EN/RU)
```json
"audioTogether": {
  "title": "Audio Together",
  "subtitle": "Choose the music and listen together",
  "createRoom": "Create Room",
  "joinRoom": "Join Room",
  "roomName": "Room Name",
  "roomPassword": "Password (optional)",
  "publicRoom": "Public",
  "privateRoom": "Private",
  "maxListeners": "Max Listeners",
  "enterRoomCode": "Enter Room Code",
  "nowPlaying": "Now Playing",
  "listeners": "Listeners",
  "syncStatus": "Sync",
  "uploadTrack": "Upload Track",
  "library": "Library",
  "searchTracks": "Search tracks...",
  "noTracks": "No tracks yet. Upload one!",
  "youAreHost": "You are the Host",
  "hostControls": "Host Controls",
  "kick": "Kick", "ban": "Ban",
  "copied": "Room link copied!", "shareRoom": "Share Room"
}
```

---

## 12. ПЛАН РЕАЛИЗАЦИИ (СПРИНТЫ)

| Спринт | Длительность | Делिवерабл |
|--------|--------------|------------|
| **Sprint 0** | 0.5 дня | Strapi collections, типы, скелет backend websocket расширения |
| **Sprint 1** | 2 дня | Backend: room management, join/leave, sync events в websocket.ts |
| **Sprint 2** | 2 дня | Frontend: Lobby (create/join), Room page layout, Socket integration |
| **Sprint 3** | 3 дня | Web Audio Player: load, play/pause/seek, waveform, volume |
| **Sprint 4** | 2 дня | Sync Engine: calibration, scheduling, drift correction |
| **Sprint 5** | 2 дня | Track Library: Strapi integration, upload, waveform generation |
| **Sprint 6** | 1.5 дня | Participants panel, host controls, chat (опционально) |
| **Sprint 7** | 1.5 дня | Polish: film themes, a11y, responsive, error states, loading |
| **Sprint 8** | 1 день | Tests, CI, deploy, launch 🎉 |

**Итого: ~15 рабочих дней (3 недели)**

---

## 13. ФАЙЛЫ ДЛЯ СОЗДАНИЯ (Чек-лист)

### Backend (Strapi)
- [ ] `backend/src/api/audio-room/` (content-type + controller/service/routes)
- [ ] `backend/src/api/audio-track/` (content-type + controller/service/routes)
- [ ] `backend/src/api/audio-tag/` (content-type)
- [ ] `backend/src/websocket.ts` — расширить audio события
- [ ] Permissions: Public read rooms/tracks, Authenticated create

### Frontend
- [ ] `client/app/(main)/practice/audio-together/layout.tsx`
- [ ] `client/app/(main)/practice/audio-together/page.tsx` (Lobby)
- [ ] `client/app/(main)/practice/audio-together/r/[roomId]/layout.tsx`
- [ ] `client/app/(main)/practice/audio-together/r/[roomId]/page.tsx`
- [ ] `client/app/(main)/practice/audio-together/_components/audio-player.tsx`
- [ ] `client/app/(main)/practice/audio-together/_components/waveform.tsx`
- [ ] `client/app/(main)/practice/audio-together/_components/room-header.tsx`
- [ ] `client/app/(main)/practice/audio-together/_components/participants-panel.tsx`
- [ ] `client/app/(main)/practice/audio-together/_components/track-selector.tsx`
- [ ] `client/app/(main)/practice/audio-together/_components/sync-status.tsx`
- [ ] `client/components/features/audio-together/use-audio-sync.ts`
- [ ] `client/components/features/audio-together/use-room.ts`
- [ ] `client/components/features/audio-together/use-track-library.ts`
- [ ] `client/lib/audio-utils.ts`
- [ ] `client/lib/audio-validation.ts`
- [ ] `client/types/audio.ts`
- [ ] `client/i18n/messages/en.json` + `ru.json` (audioTogether keys)
- [ ] `client/lib/site.ts` (PRACTICE_SEO + SITEMAP_ROUTES)

### Tests
- [ ] `client/lib/__tests__/audio-utils.test.ts`
- [ ] `client/components/features/audio-together/__tests__/use-audio-sync.test.ts`
- [ ] `client/e2e/audio-together.spec.ts`

---

**Backend готов (Strapi + Socket.IO), начинаем реализацию.**