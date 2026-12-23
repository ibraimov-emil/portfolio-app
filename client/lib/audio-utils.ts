/**
 * Audio utilities for Web Audio API
 * Waveform generation, audio decoding, visualization helpers
 */

export interface WaveformData {
  peaks: number[];
  sampleRate: number;
}

export interface AudioBufferInfo {
  duration: number;
  sampleRate: number;
  numberOfChannels: number;
  length: number;
}

/**
 * Base origin for Strapi media files (uploaded audio / covers).
 * Media URLs returned by Strapi are relative (`/uploads/...`).
 */
export const MEDIA_ORIGIN = (
  process.env.NEXT_PUBLIC_API_URL_IMAGE || 'http://localhost:1337'
).replace(/\/+$/, '');

/**
 * Resolve a Strapi media URL to an absolute URL the browser can fetch/play.
 */
export function getMediaUrl(url?: string | null): string {
  if (!url) return '';
  if (/^(https?:|blob:|data:)/i.test(url)) return url;
  return `${MEDIA_ORIGIN}/${url.replace(/^\/+/, '')}`;
}

/**
 * Generate waveform peaks from an AudioBuffer
 * Uses OfflineAudioContext for fast processing
 */
export async function generateWaveform(
  audioBuffer: AudioBuffer,
  options: {
    samplesPerPixel?: number;
    targetPeaks?: number;
  } = {}
): Promise<WaveformData> {
  const { samplesPerPixel = 512, targetPeaks = 2000 } = options;

  // Calculate optimal samples per pixel to get target peaks
  const totalSamples = audioBuffer.length;
  const calculatedSamplesPerPixel = Math.max(1, Math.floor(totalSamples / targetPeaks));
  const finalSamplesPerPixel = Math.min(samplesPerPixel, calculatedSamplesPerPixel);

  // Create offline context for rendering (length must be an integer).
  const offlineCtx = new OfflineAudioContext(
    1, // mono
    Math.max(1, Math.floor(audioBuffer.duration * audioBuffer.sampleRate)),
    audioBuffer.sampleRate
  );

  const source = offlineCtx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(offlineCtx.destination);
  source.start(0);

  const rendered = await offlineCtx.startRendering();
  const channelData = rendered.getChannelData(0);

  // Downsample to peaks
  const peaks: number[] = [];
  const blockSize = finalSamplesPerPixel;

  for (let i = 0; i < channelData.length; i += blockSize) {
    const block = channelData.slice(i, i + blockSize);
    // Find peak (max absolute value) in this block
    let max = 0;
    for (let j = 0; j < block.length; j++) {
      const abs = Math.abs(block[j]);
      if (abs > max) max = abs;
    }
    peaks.push(max);
  }

  return {
    peaks: normalizeWaveform(peaks),
    sampleRate: audioBuffer.sampleRate,
  };
}

/**
 * Normalize waveform peaks to 0..1 range
 */
export function normalizeWaveform(peaks: number[]): number[] {
  const max = Math.max(...peaks, 0.001); // avoid division by zero
  return peaks.map(p => Math.min(p / max, 1));
}

/**
 * Decode audio file to AudioBuffer
 */
export async function decodeAudioFile(
  file: File | ArrayBuffer,
  audioContext: AudioContext
): Promise<AudioBuffer> {
  const arrayBuffer = file instanceof File ? await file.arrayBuffer() : file;
  return audioContext.decodeAudioData(arrayBuffer);
}

/**
 * Load audio from URL and decode
 */
export async function loadAudioFromUrl(
  url: string,
  audioContext: AudioContext
): Promise<AudioBuffer> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load audio: ${response.statusText}`);
  }
  const arrayBuffer = await response.arrayBuffer();
  return audioContext.decodeAudioData(arrayBuffer);
}

/**
 * Get audio buffer info
 */
export function getAudioBufferInfo(buffer: AudioBuffer): AudioBufferInfo {
  return {
    duration: buffer.duration,
    sampleRate: buffer.sampleRate,
    numberOfChannels: buffer.numberOfChannels,
    length: buffer.length,
  };
}

/**
 * Create a shortened/preview version of waveform for thumbnails
 */
export function createWaveformThumbnail(
  peaks: number[],
  targetLength: number = 100
): number[] {
  if (peaks.length <= targetLength) return peaks;

  const result: number[] = [];
  const ratio = peaks.length / targetLength;

  for (let i = 0; i < targetLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.floor((i + 1) * ratio);
    const slice = peaks.slice(start, end);
    const max = Math.max(...slice, 0);
    result.push(max);
  }

  return normalizeWaveform(result);
}

/**
 * Interpolate waveform peaks for smooth rendering
 */
export function interpolateWaveform(peaks: number[], targetLength: number): number[] {
  if (peaks.length >= targetLength) return peaks;

  const result: number[] = [];
  const ratio = (peaks.length - 1) / (targetLength - 1);

  for (let i = 0; i < targetLength; i++) {
    const srcIndex = i * ratio;
    const idx0 = Math.floor(srcIndex);
    const idx1 = Math.min(idx0 + 1, peaks.length - 1);
    const t = srcIndex - idx0;
    const val = peaks[idx0] * (1 - t) + peaks[idx1] * t;
    result.push(val);
  }

  return result;
}

/**
 * Format time in seconds to MM:SS or HH:MM:SS
 */
export function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '0:00';

  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/** Alias used by UI components that format track durations. */
export function formatDuration(seconds: number): string {
  return formatTime(seconds);
}

/**
 * Parse time string (MM:SS or HH:MM:SS) to seconds
 */
export function parseTime(timeStr: string): number {
  const parts = timeStr.split(':').map(Number);
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return 0;
}

/**
 * Calculate playback progress (0..1)
 */
export function getProgress(currentTime: number, duration: number): number {
  if (!duration || duration <= 0) return 0;
  return Math.max(0, Math.min(1, currentTime / duration));
}

/**
 * Convert progress (0..1) to time
 */
export function progressToTime(progress: number, duration: number): number {
  return Math.max(0, Math.min(1, progress)) * duration;
}

/**
 * Audio file validation constants
 */
export const AUDIO_VALIDATION = {
  ALLOWED_MIME_TYPES: [
    'audio/mpeg',
    'audio/mp3',
    'audio/ogg',
    'audio/wav',
    'audio/x-wav',
    'audio/wave',
    'audio/mp4',
    'audio/m4a',
    'audio/x-m4a',
    'audio/webm',
    'audio/aac',
    'audio/flac',
    'audio/x-flac',
  ],
  ALLOWED_EXTENSIONS: ['mp3', 'ogg', 'wav', 'm4a', 'mp4', 'webm', 'aac', 'flac'],
  MAX_FILE_SIZE: 50 * 1024 * 1024, // 50 MB
  MAX_DURATION: 7200, // 2 hours in seconds
  MIN_DURATION: 0.5, // 0.5 seconds
} as const;

/**
 * Validate audio file
 */
export function validateAudioFile(file: File): { valid: boolean; error?: string } {
  // Check MIME type (fall back to the extension when the OS reports none).
  const ext = file.name?.split('.').pop()?.toLowerCase() || '';
  const mimeAllowed = (AUDIO_VALIDATION.ALLOWED_MIME_TYPES as readonly string[]).includes(file.type);
  const extAllowed = (AUDIO_VALIDATION.ALLOWED_EXTENSIONS as readonly string[]).includes(ext);
  if (!mimeAllowed && !extAllowed) {
    return {
      valid: false,
      error: `Unsupported format. Allowed: MP3, OGG, WAV, M4A, AAC, FLAC, WebM`,
    };
  }

  // Check file size
  if (file.size > AUDIO_VALIDATION.MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File too large. Maximum size: ${formatFileSize(AUDIO_VALIDATION.MAX_FILE_SIZE)}`,
    };
  }

  // Check file name
  if (!file.name || file.name.length > 255) {
    return {
      valid: false,
      error: 'Invalid file name',
    };
  }

  return { valid: true };
}

/**
 * Format file size to human readable
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

/**
 * Create object URL for audio preview
 */
export function createAudioObjectUrl(file: File): string {
  return URL.createObjectURL(file);
}

/**
 * Revoke object URL
 */
export function revokeAudioObjectUrl(url: string): void {
  URL.revokeObjectURL(url);
}

/**
 * Check if browser supports Web Audio API
 */
export function isWebAudioSupported(): boolean {
  return typeof window !== 'undefined' &&
    (window.AudioContext || (window as any).webkitAudioContext) !== undefined;
}

/**
 * Check if browser supports specific audio format
 */
export function canPlayAudioFormat(mimeType: string): boolean {
  if (typeof document === 'undefined') return false;
  const audio = document.createElement('audio');
  return audio.canPlayType(mimeType) !== '';
}

/**
 * Get supported audio formats
 */
export function getSupportedAudioFormats(): string[] {
  const formats = AUDIO_VALIDATION.ALLOWED_MIME_TYPES;
  return formats.filter(canPlayAudioFormat);
}

/**
 * Debounce function
 */
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  return (...args: Parameters<T>) => {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Throttle function
 */
export function throttle<T extends (...args: any[]) => any>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}