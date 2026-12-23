'use client';

import { useState, useCallback, useRef } from 'react';
import { audioTrackApi } from '@/lib/socket';
import { validateAudioFileClient } from '@/lib/audio-validation';
import { generateWaveform, getMediaUrl } from '@/lib/audio-utils';
import type {
  AudioTrack,
  WaveformData,
  UploadTrackInput,
  UseTrackLibraryReturn,
} from '@/types/audio';

/**
 * Track Library Hook
 * Handles fetching, searching, uploading tracks and waveform generation.
 */
export function useTrackLibrary(): UseTrackLibraryReturn {
  const [tracks, setTracks] = useState<AudioTrack[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // ---------------------------------------------------------------------------
  // FETCH TRACKS
  // ---------------------------------------------------------------------------

  const fetchTracks = useCallback(
    async (params?: { page?: number; pageSize?: number; q?: string }) => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await audioTrackApi.list({ pageSize: 100, ...params });
        setTracks(response.data || []);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load tracks';
        setError(new Error(message));
        console.error('[useTrackLibrary] Fetch error:', err);
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  // ---------------------------------------------------------------------------
  // SEARCH TRACKS
  // ---------------------------------------------------------------------------

  const searchTracks = useCallback(
    async (query: string) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      await fetchTracks({ q: query.trim() || undefined, pageSize: 100 });
    },
    [fetchTracks],
  );

  // ---------------------------------------------------------------------------
  // UPLOAD TRACK
  // ---------------------------------------------------------------------------

  const uploadTrack = useCallback(async (input: UploadTrackInput): Promise<AudioTrack> => {
    setError(null);

    const validation = await validateAudioFileClient(input.file);
    if (!validation.valid) {
      const err = new Error(validation.error || 'Invalid audio file');
      setError(err);
      throw err;
    }

    let audioCtx: AudioContext | null = null;
    try {
      // Decode locally to obtain duration + waveform before uploading.
      const Ctor = window.AudioContext || (window as any).webkitAudioContext;
      audioCtx = new Ctor();
      const arrayBuffer = await input.file.arrayBuffer();
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
      const duration = audioBuffer.duration;
      const waveform = await generateWaveform(audioBuffer, { targetPeaks: 600 });

      const response = await audioTrackApi.upload(input.file, {
        title: input.title,
        artist: input.artist,
        album: input.album,
        duration,
        waveformData: waveform,
      });
      const newTrack = response.data;
      setTracks((prev) => [newTrack, ...prev]);
      return newTrack;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upload failed';
      setError(new Error(message));
      throw err;
    } finally {
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
    }
  }, []);

  // ---------------------------------------------------------------------------
  // DELETE TRACK
  // ---------------------------------------------------------------------------

  const deleteTrack = useCallback(async (trackId: string) => {
    try {
      await audioTrackApi.delete(trackId);
      setTracks((prev) =>
        prev.filter((t) => t.id !== trackId && t.documentId !== trackId),
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Delete failed';
      setError(new Error(message));
      throw err;
    }
  }, []);

  // ---------------------------------------------------------------------------
  // GET WAVEFORM (client-side generation fallback)
  // ---------------------------------------------------------------------------

  const getWaveform = useCallback(async (track: AudioTrack): Promise<WaveformData> => {
    if (track.waveformData) {
      return track.waveformData;
    }

    let audioCtx: AudioContext | null = null;
    try {
      const Ctor = window.AudioContext || (window as any).webkitAudioContext;
      audioCtx = new Ctor();
      const arrayBuffer = await fetch(getMediaUrl(track.audioFile.url)).then((r) => {
        if (!r.ok) throw new Error(`Failed to fetch audio (${r.status})`);
        return r.arrayBuffer();
      });
      const buffer = await audioCtx.decodeAudioData(arrayBuffer);
      return await generateWaveform(buffer, { targetPeaks: 600 });
    } catch (err) {
      console.error('[useTrackLibrary] Waveform generation failed:', err);
      return { peaks: new Array(100).fill(0), sampleRate: 44100 };
    } finally {
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
    }
  }, []);

  return {
    tracks,
    isLoading,
    error,
    fetchTracks,
    searchTracks,
    uploadTrack,
    deleteTrack,
    getWaveform,
  };
}
