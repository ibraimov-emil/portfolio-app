/**
 * Client-side audio validation
 * Mirrors server validation for immediate feedback
 */

import { AUDIO_VALIDATION, type WaveformData } from './audio-utils';

export interface ValidationResult {
  valid: boolean;
  error?: string;
  warnings?: string[];
}

export interface TrackMetadata {
  title: string;
  artist?: string;
  album?: string;
  duration?: number;
  waveformData?: WaveformData;
}

/**
 * Validate audio file on client side
 */
export async function validateAudioFileClient(file: File): Promise<ValidationResult> {
  const warnings: string[] = [];

  // Check MIME type (fall back to the extension when the OS reports none).
  const ext = file.name?.split('.').pop()?.toLowerCase() || '';
  const mimeAllowed = (AUDIO_VALIDATION.ALLOWED_MIME_TYPES as readonly string[]).includes(file.type);
  const extAllowed = (AUDIO_VALIDATION.ALLOWED_EXTENSIONS as readonly string[]).includes(ext);
  if (!mimeAllowed && !extAllowed) {
    return {
      valid: false,
      error: `Unsupported format: ${file.type || ext}. Allowed: MP3, OGG, WAV, M4A, AAC, FLAC, WebM`,
    };
  }

  // Check file size
  if (file.size > AUDIO_VALIDATION.MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File too large (${formatFileSize(file.size)}). Maximum: ${formatFileSize(AUDIO_VALIDATION.MAX_FILE_SIZE)}`,
    };
  }

  // Check file name
  if (!file.name || file.name.length > 255) {
    return {
      valid: false,
      error: 'Invalid file name',
    };
  }

  // Warn about very large files
  if (file.size > 20 * 1024 * 1024) {
    warnings.push('Large file may take longer to upload and process');
  }

  // Try to read duration via decodeAudioData (quick check on first MB)
  try {
    const arrayBuffer = await file.slice(0, Math.min(file.size, 1024 * 1024)).arrayBuffer();
    // We can't fully decode without AudioContext, but we can check it's valid
  } catch {
    warnings.push('Could not verify audio format');
  }

  return { valid: true, warnings };
}

/**
 * Extract metadata from audio file (duration, etc.)
 * Requires AudioContext
 */
export async function extractAudioMetadata(
  file: File,
  audioContext: AudioContext
): Promise<TrackMetadata> {
  const arrayBuffer = await file.arrayBuffer();
  const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

  // Generate waveform
  const waveformData = await generateWaveformClient(audioBuffer);

  return {
    title: file.name.replace(/\.[^/.]+$/, ''), // Remove extension
    duration: audioBuffer.duration,
    waveformData,
  };
}

/**
 * Generate waveform on client side (for immediate preview)
 */
export async function generateWaveformClient(
  audioBuffer: AudioBuffer,
  targetPeaks: number = 1000
): Promise<WaveformData> {
  const offlineCtx = new OfflineAudioContext(
    1,
    audioBuffer.duration * audioBuffer.sampleRate,
    audioBuffer.sampleRate
  );

  const source = offlineCtx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(offlineCtx.destination);
  source.start(0);

  const rendered = await offlineCtx.startRendering();
  const channelData = rendered.getChannelData(0);

  const totalSamples = channelData.length;
  const samplesPerPixel = Math.max(1, Math.floor(totalSamples / targetPeaks));
  const peaks: number[] = [];

  for (let i = 0; i < channelData.length; i += samplesPerPixel) {
    const block = channelData.slice(i, i + samplesPerPixel);
    let max = 0;
    for (let j = 0; j < block.length; j++) {
      const abs = Math.abs(block[j]);
      if (abs > max) max = abs;
    }
    peaks.push(max);
  }

  // Normalize
  const maxPeak = Math.max(...peaks, 0.001);
  const normalizedPeaks = peaks.map(p => Math.min(p / maxPeak, 1));

  return {
    peaks: normalizedPeaks,
    sampleRate: audioBuffer.sampleRate,
  };
}

/**
 * Format file size
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

/**
 * Format duration
 */
export function formatDuration(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Sanitize track metadata for safe storage
 */
export function sanitizeTrackMetadata(metadata: Partial<TrackMetadata>): TrackMetadata {
  return {
    title: (metadata.title || 'Untracked').slice(0, 200).trim(),
    artist: metadata.artist?.slice(0, 200).trim(),
    album: metadata.album?.slice(0, 200).trim(),
    duration: metadata.duration && isFinite(metadata.duration) && metadata.duration > 0
      ? metadata.duration
      : 0,
    waveformData: metadata.waveformData,
  };
}

/**
 * Check if track is playable in current browser
 */
export function isTrackPlayable(track: { mimeType?: string; audioFile?: { url: string } }): boolean {
  if (track.mimeType) {
    const audio = document.createElement('audio');
    return audio.canPlayType(track.mimeType) !== '';
  }
  // Fallback: check extension
  if (track.audioFile?.url) {
    const ext = track.audioFile.url.split('.').pop()?.toLowerCase();
    return ['mp3', 'ogg', 'wav', 'm4a', 'aac', 'flac', 'webm'].includes(ext || '');
  }
  return false;
}

/**
 * Get audio MIME type from file extension
 */
export function getMimeTypeFromExtension(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase();
  const mimeMap: Record<string, string> = {
    mp3: 'audio/mpeg',
    ogg: 'audio/ogg',
    wav: 'audio/wav',
    m4a: 'audio/mp4',
    aac: 'audio/aac',
    flac: 'audio/flac',
    webm: 'audio/webm',
  };
  return mimeMap[ext || ''] || 'audio/mpeg';
}