'use client';

import { useEffect, useRef, useState } from 'react';
import { audioEvents, getSocket } from '@/lib/socket';
import { generateWaveform, getMediaUrl } from '@/lib/audio-utils';
import type {
  AudioSyncPayload,
  AudioTrackChangePayload,
  AudioRoomState,
  AudioTrack,
  WaveformData,
  SyncInfo,
  PlayerStatus,
  UseAudioSyncReturn,
} from '@/types/audio';

interface PlayAnchor {
  /** AudioContext time (seconds) corresponding to `position`. */
  ctxTime: number;
  /** Track position (seconds) at `ctxTime`. */
  position: number;
}

interface PendingCommand {
  playing: boolean;
  position: number;
  serverTime: number;
}

const PING_SAMPLES = 5;
const DRIFT_TOLERANCE_SEC = 0.05;
const CORRECTION_LEAD_SEC = 0.06;

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/**
 * Audio Sync Engine Hook
 *
 * Owns the Web Audio graph (AudioContext -> GainNode -> destination) and is the
 * single place that schedules playback. Every play/pause/seek/track-change
 * command from the server is anchored to a server timestamp and translated to
 * an AudioContext start time using the NTP-style clock offset.
 */
export function useAudioSync(): UseAudioSyncReturn {
  // UI state
  const [syncInfo, setSyncInfo] = useState<SyncInfo>({
    status: 'calibrating',
    offset: 0,
    rtt: 0,
    lastSync: 0,
  });
  const [status, setStatus] = useState<PlayerStatus>('idle');
  const [track, setTrack] = useState<AudioTrack | null>(null);
  const [waveformData, setWaveformData] = useState<WaveformData | null>(null);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [needsUnlock, setNeedsUnlock] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Audio graph + scheduling refs (never read stale closure state)
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const bufferRef = useRef<AudioBuffer | null>(null);
  const trackRef = useRef<AudioTrack | null>(null);
  const loadedKeyRef = useRef<string | null>(null);
  const loadTokenRef = useRef(0);
  const anchorRef = useRef<PlayAnchor | null>(null);
  const pausedPosRef = useRef(0);
  const playingRef = useRef(false);
  const offsetRef = useRef(0);
  const volumeRef = useRef(1);
  const pendingRef = useRef<PendingCommand | null>(null);
  const calibratingRef = useRef(false);
  const roomIdRef = useRef<string | null>(null);

  // ---------------------------------------------------------------------------
  // AUDIO CONTEXT
  // ---------------------------------------------------------------------------

  function ensureContext(): AudioContext {
    if (ctxRef.current) return ctxRef.current;

    const Ctor: typeof AudioContext | undefined =
      typeof window !== 'undefined'
        ? window.AudioContext || (window as any).webkitAudioContext
        : undefined;
    if (!Ctor) {
      throw new Error('Web Audio API is not supported in this browser');
    }

    const ctx = new Ctor();
    const gain = ctx.createGain();
    gain.gain.value = volumeRef.current;
    gain.connect(ctx.destination);

    ctxRef.current = ctx;
    gainRef.current = gain;
    setNeedsUnlock(ctx.state === 'suspended');
    return ctx;
  }

  async function unlock(): Promise<void> {
    try {
      const ctx = ensureContext();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      setNeedsUnlock(ctx.state === 'suspended');
    } catch {
      // Autoplay policy can still reject outside a user gesture.
    }
  }

  // ---------------------------------------------------------------------------
  // TRANSPORT INTERNALS
  // ---------------------------------------------------------------------------

  function getExpectedPosition(): number {
    const ctx = ctxRef.current;
    const anchor = anchorRef.current;
    const buffer = bufferRef.current;
    const max = buffer?.duration ?? 0;

    if (playingRef.current && ctx && anchor) {
      return clamp(anchor.position + (ctx.currentTime - anchor.ctxTime), 0, max);
    }
    return clamp(pausedPosRef.current, 0, max);
  }

  function stopSourceAt(when?: number): void {
    const source = sourceRef.current;
    sourceRef.current = null;
    if (!source) return;

    try {
      const ctx = ctxRef.current;
      if (when !== undefined && ctx && when > ctx.currentTime + 0.005) {
        source.stop(when);
      } else {
        source.stop();
      }
    } catch {
      // Source may have already ended.
    }
  }

  function pauseInternal(positionSec: number): void {
    const buffer = bufferRef.current;
    const clamped = clamp(positionSec, 0, buffer?.duration ?? 0);

    stopSourceAt();
    playingRef.current = false;
    anchorRef.current = null;
    pausedPosRef.current = clamped;

    setIsPlaying(false);
    setPosition(clamped);
    if (buffer) setStatus('paused');
  }

  /**
   * Schedule a source node so that at server timestamp `serverTime` the track
   * is at `positionSec`. Commands may arrive slightly early (play lead) or
   * late (network delay / initial state), both are handled by the anchor.
   */
  function schedulePlay(positionSec: number, serverTime: number): void {
    let ctx: AudioContext;
    try {
      ctx = ensureContext();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Audio is not supported');
      setStatus('error');
      return;
    }

    const buffer = bufferRef.current;
    if (!buffer || buffer.duration <= 0) {
      pendingRef.current = { playing: true, position: positionSec, serverTime };
      return;
    }

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const basePos = Math.max(0, positionSec);
    const nowServer = Date.now() + offsetRef.current;
    // AudioContext time that corresponds to the server timestamp.
    const whenCtxTime = ctx.currentTime + (serverTime - nowServer) / 1000;
    const startAt = Math.max(ctx.currentTime, whenCtxTime);
    const startOffset = basePos + (startAt - whenCtxTime);

    if (startOffset >= buffer.duration - 0.01) {
      pauseInternal(buffer.duration);
      return;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(gainRef.current ?? ctx.destination);
    source.onended = () => {
      if (sourceRef.current !== source) return;
      sourceRef.current = null;
      playingRef.current = false;
      anchorRef.current = null;
      pausedPosRef.current = buffer.duration;
      setIsPlaying(false);
      setPosition(buffer.duration);
      setStatus('paused');
    };

    const previous = sourceRef.current;
    sourceRef.current = source;
    source.start(startAt, Math.max(0, startOffset));

    // Gapless handover for seek/resync: the old source plays until the new one
    // starts, then stops at exactly the same AudioContext timestamp.
    if (previous) {
      try {
        if (startAt > ctx.currentTime + 0.005) previous.stop(startAt);
        else previous.stop();
      } catch {
        // ignore
      }
    }

    anchorRef.current = { ctxTime: whenCtxTime, position: basePos };
    playingRef.current = true;
    pausedPosRef.current = startOffset;
    setIsPlaying(true);
    setStatus('playing');
    setError(null);
    setPosition(clamp(basePos + (ctx.currentTime - whenCtxTime), 0, buffer.duration));
    setNeedsUnlock(ctx.state === 'suspended');
  }

  function applyPositionCommand(playing: boolean, pos: number, serverTime: number): void {
    if (!bufferRef.current) {
      pendingRef.current = { playing, position: pos, serverTime };
      return;
    }
    pendingRef.current = null;
    if (playing) {
      schedulePlay(pos, serverTime);
    } else {
      pauseInternal(pos);
    }
  }

  function takePending(): PendingCommand | null {
    const pending = pendingRef.current;
    pendingRef.current = null;
    return pending;
  }

  async function loadTrack(trackToLoad: AudioTrack): Promise<void> {
    const key = trackToLoad.documentId || trackToLoad.id;

    // Same track already decoded (e.g. room-state refresh): keep the buffer.
    if (loadedKeyRef.current === key && bufferRef.current) {
      trackRef.current = trackToLoad;
      setTrack(trackToLoad);
      setWaveformData(trackToLoad.waveformData ?? null);
      return;
    }

    const token = ++loadTokenRef.current;
    loadedKeyRef.current = key;
    trackRef.current = trackToLoad;
    setTrack(trackToLoad);
    setWaveformData(trackToLoad.waveformData ?? null);

    stopSourceAt();
    playingRef.current = false;
    anchorRef.current = null;
    pausedPosRef.current = 0;
    bufferRef.current = null;
    pendingRef.current = null;

    setIsPlaying(false);
    setPosition(0);
    setDuration(trackToLoad.duration || 0);
    setStatus('loading');
    setError(null);

    try {
      const ctx = ensureContext();
      const url = getMediaUrl(trackToLoad.audioFile?.url);
      if (!url) throw new Error('Track has no audio file');

      const response = await fetch(url);
      if (!response.ok) throw new Error(`Failed to load audio (${response.status})`);
      const arrayBuffer = await response.arrayBuffer();
      if (loadTokenRef.current !== token) return;

      const decoded = await ctx.decodeAudioData(arrayBuffer);
      if (loadTokenRef.current !== token) return;

      bufferRef.current = decoded;
      setDuration(decoded.duration);
      setStatus('ready');

      // Generate a waveform when the track was saved without one.
      if (!trackToLoad.waveformData) {
        generateWaveform(decoded, { targetPeaks: 500 })
          .then((waveform) => {
            if (loadTokenRef.current === token) setWaveformData(waveform);
          })
          .catch(() => {});
      }

      const pending = takePending();
      if (pending) {
        if (pending.playing) {
          schedulePlay(pending.position, pending.serverTime);
        } else {
          pauseInternal(pending.position);
          setStatus('paused');
        }
      }
    } catch (err) {
      if (loadTokenRef.current !== token) return;
      const message = err instanceof Error ? err.message : 'Failed to load audio';
      setError(message);
      setStatus('error');
    }
  }

  // ---------------------------------------------------------------------------
  // SOCKET EVENT HANDLERS
  // ---------------------------------------------------------------------------

  function handleRoomState(state: AudioRoomState): void {
    roomIdRef.current = state.slug || state.id || roomIdRef.current;
    const nextTrack = state.currentTrack;

    if (!nextTrack) {
      loadTokenRef.current += 1;
      stopSourceAt();
      loadedKeyRef.current = null;
      bufferRef.current = null;
      trackRef.current = null;
      playingRef.current = false;
      anchorRef.current = null;
      pausedPosRef.current = 0;
      pendingRef.current = null;
      setTrack(null);
      setWaveformData(null);
      setDuration(0);
      setPosition(0);
      setIsPlaying(false);
      setStatus('idle');
      return;
    }

    const serverTime = state.serverTime ?? Date.now();
    const key = nextTrack.documentId || nextTrack.id;

    if (loadedKeyRef.current === key && bufferRef.current) {
      trackRef.current = nextTrack;
      setTrack(nextTrack);
      if (nextTrack.waveformData) setWaveformData(nextTrack.waveformData);
      applyPositionCommand(state.isPlaying, state.currentPosition, serverTime);
      return;
    }

    void loadTrack(nextTrack);
    // Set after loadTrack's synchronous reset, before the fetch resolves.
    pendingRef.current = {
      playing: state.isPlaying,
      position: state.currentPosition,
      serverTime,
    };
  }

  function handleSyncPlay(payload: AudioSyncPayload): void {
    applyPositionCommand(true, payload.position, payload.serverTime);
  }

  function handleSyncPause(payload: AudioSyncPayload): void {
    applyPositionCommand(false, payload.position, payload.serverTime);
  }

  function handleSyncSeek(payload: AudioSyncPayload): void {
    applyPositionCommand(playingRef.current, payload.position, payload.serverTime);
  }

  function handleSyncTrackChange(payload: AudioTrackChangePayload): void {
    const nextTrack = payload.track;
    const key = nextTrack.documentId || nextTrack.id;
    const pos = payload.position ?? 0;

    if (loadedKeyRef.current === key && bufferRef.current) {
      trackRef.current = nextTrack;
      setTrack(nextTrack);
      setWaveformData(nextTrack.waveformData ?? null);
      pauseInternal(pos);
      return;
    }

    void loadTrack(nextTrack);
    pendingRef.current = { playing: false, position: pos, serverTime: payload.serverTime };
  }

  function handleSyncCorrection(payload: AudioSyncPayload): void {
    const ctx = ctxRef.current;
    const anchor = anchorRef.current;
    const buffer = bufferRef.current;
    if (!playingRef.current || !ctx || !anchor || !buffer) return;

    const nowServer = Date.now() + offsetRef.current;
    const elapsed = Math.max(0, nowServer - payload.serverTime) / 1000;
    const targetNow = payload.position + elapsed;
    const expected = anchor.position + (ctx.currentTime - anchor.ctxTime);
    const drift = expected - targetNow; // positive: local playback is ahead

    setSyncInfo((prev) => ({
      ...prev,
      drift,
      lastSync: Date.now(),
      status: Math.abs(drift) > DRIFT_TOLERANCE_SEC ? 'drift' : 'synced',
    }));

    if (Math.abs(drift) > DRIFT_TOLERANCE_SEC) {
      // Re-anchor with a small lead so the new source starts cleanly.
      schedulePlay(
        targetNow + CORRECTION_LEAD_SEC,
        nowServer + CORRECTION_LEAD_SEC * 1000,
      );
    }
  }

  // ---------------------------------------------------------------------------
  // CLOCK CALIBRATION (NTP-style)
  // ---------------------------------------------------------------------------

  async function calibrate(): Promise<void> {
    if (calibratingRef.current) return;
    calibratingRef.current = true;
    setSyncInfo((prev) => ({ ...prev, status: 'calibrating' }));

    const samples: Array<{ offset: number; rtt: number }> = [];

    for (let i = 0; i < PING_SAMPLES; i++) {
      try {
        const t0 = performance.now();
        const localEpochAtSend = Date.now();
        const serverTime = await audioEvents.ping();
        const t1 = performance.now();

        const rtt = t1 - t0;
        const localMidEpoch = localEpochAtSend + rtt / 2;
        samples.push({ offset: serverTime - localMidEpoch, rtt });
      } catch {
        // Skip failed sample; retry loop or next periodic calibration.
      }
    }

    calibratingRef.current = false;

    if (samples.length === 0) {
      setSyncInfo((prev) => ({ ...prev, status: 'disconnected' }));
      return;
    }

    samples.sort((a, b) => a.offset - b.offset);
    const median = samples[Math.floor(samples.length / 2)];
    const avgRtt = samples.reduce((sum, s) => sum + s.rtt, 0) / samples.length;

    offsetRef.current = median.offset;
    setSyncInfo({
      status: 'synced',
      offset: median.offset,
      rtt: avgRtt,
      lastSync: Date.now(),
    });
  }

  // ---------------------------------------------------------------------------
  // LIFECYCLE
  // ---------------------------------------------------------------------------

  useEffect(() => {
    try {
      const ctx = ensureContext();
      if (ctx.state === 'suspended') setNeedsUnlock(true);
    } catch {
      // Reported when the user tries to play.
    }

    const onConnect = () => {
      setSyncInfo((prev) => ({ ...prev, status: 'calibrating' }));
      void calibrate();
    };
    const onDisconnect = () => {
      setSyncInfo((prev) => ({ ...prev, status: 'disconnected' }));
    };

    const socket = getSocket();
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);

    audioEvents.onRoomState(handleRoomState);
    audioEvents.onSyncPlay(handleSyncPlay);
    audioEvents.onSyncPause(handleSyncPause);
    audioEvents.onSyncSeek(handleSyncSeek);
    audioEvents.onSyncTrackChange(handleSyncTrackChange);
    audioEvents.onSyncCorrection(handleSyncCorrection);

    const resume = () => {
      void unlock();
    };
    document.addEventListener('pointerdown', resume);
    document.addEventListener('keydown', resume);

    void calibrate();
    const calibrationTimer = setInterval(() => {
      void calibrate();
    }, 30000);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);

      audioEvents.offRoomState(handleRoomState);
      audioEvents.offSyncPlay(handleSyncPlay);
      audioEvents.offSyncPause(handleSyncPause);
      audioEvents.offSyncSeek(handleSyncSeek);
      audioEvents.offSyncTrackChange(handleSyncTrackChange);
      audioEvents.offSyncCorrection(handleSyncCorrection);

      document.removeEventListener('pointerdown', resume);
      document.removeEventListener('keydown', resume);
      clearInterval(calibrationTimer);
    };
    // All handlers only touch refs and stable state setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll the playhead while playing for smooth UI updates.
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setPosition(getExpectedPosition());
    }, 100);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying]);

  // ---------------------------------------------------------------------------
  // PUBLIC API
  // ---------------------------------------------------------------------------

  function setVolume(next: number): void {
    const clamped = clamp(next, 0, 1);
    volumeRef.current = clamped;
    setVolumeState(clamped);
    if (gainRef.current) {
      gainRef.current.gain.value = clamped;
    }
  }

  function getPosition(): number {
    return getExpectedPosition();
  }

  function stop(): void {
    loadTokenRef.current += 1;
    stopSourceAt();
    playingRef.current = false;
    anchorRef.current = null;
    pausedPosRef.current = 0;
    pendingRef.current = null;
    loadedKeyRef.current = null;
    bufferRef.current = null;
    trackRef.current = null;

    setTrack(null);
    setWaveformData(null);
    setDuration(0);
    setPosition(0);
    setIsPlaying(false);
    setStatus('idle');
    setError(null);
  }

  function requestResync(): void {
    if (roomIdRef.current) {
      audioEvents.requestSync(roomIdRef.current);
    }
  }

  return {
    syncInfo,
    status,
    track,
    waveformData,
    position,
    duration,
    volume,
    isPlaying,
    needsUnlock,
    error,
    calibrate,
    setVolume,
    getPosition,
    unlock,
    stop,
    requestResync,
  };
}
