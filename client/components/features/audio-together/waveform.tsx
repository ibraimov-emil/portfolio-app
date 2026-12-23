'use client';

import { useCallback, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import type { WaveformData } from '@/types/audio';

type WaveformColor = 'primary' | 'accent' | 'muted';

const COLOR_TOKENS: Record<WaveformColor, { token: string; fallback: string }> = {
  primary: { token: '--primary', fallback: '#16a34a' },
  accent: { token: '--film-accent', fallback: '#c08a3e' },
  muted: { token: '--muted-foreground', fallback: '#71717a' },
};

/**
 * Resolve a CSS custom property token using the browser's own style engine.
 * The variables may be raw HSL channels (`142 70% 45%`) or aliases to other
 * variables (`var(--film-accent)`), so resolving through `color` is the only
 * reliable way to get a canvas-compatible color in every theme.
 */
function resolveCanvasColor(el: HTMLElement, token: string, fallback: string): string {
  try {
    const style = getComputedStyle(el);
    if (!style.getPropertyValue(token).trim()) return fallback;

    const previous = el.style.color;
    el.style.color = `var(${token})`;
    const resolved = getComputedStyle(el).color;
    el.style.color = previous;

    if (!resolved || resolved === 'rgba(0, 0, 0, 0)' || resolved.startsWith('var(')) {
      return fallback;
    }
    return resolved;
  } catch {
    return fallback;
  }
}

function setupCanvas(canvas: HTMLCanvasElement, height: number) {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const width = rect.width || canvas.clientWidth || 300;
  const h = rect.height || height;

  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width, height: h };
}

interface WaveformProps {
  data: WaveformData | null;
  progress: number; // 0..1
  duration: number;
  currentTime: number;
  className?: string;
  height?: number;
  showPlayhead?: boolean;
  onSeek?: (position: number) => void;
  color?: WaveformColor;
}

export function Waveform({
  data,
  progress,
  duration,
  currentTime,
  className,
  height = 120,
  showPlayhead = true,
  onSeek,
  color = 'accent',
}: WaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const setup = setupCanvas(canvas, height);
    if (!setup) return;
    const { ctx, width, height: h } = setup;

    const centerY = h / 2;
    const maxHeight = h * 0.4;

    ctx.clearRect(0, 0, width, h);

    const mutedColor = resolveCanvasColor(
      canvas,
      COLOR_TOKENS.muted.token,
      COLOR_TOKENS.muted.fallback,
    );
    const activeColor = resolveCanvasColor(
      canvas,
      COLOR_TOKENS[color].token,
      COLOR_TOKENS[color].fallback,
    );

    const peaks = data?.peaks?.length ? data.peaks : null;

    if (!peaks) {
      // Placeholder baseline when no waveform data is available yet.
      ctx.strokeStyle = mutedColor;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, centerY);
      ctx.lineTo(width, centerY);
      ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }

    const clampedProgress = Math.max(0, Math.min(1, progress));
    const progressX = width * clampedProgress;
    const barWidth = Math.max(1, width / peaks.length);
    const gap = barWidth > 2 ? Math.min(1, barWidth * 0.25) : 0;

    for (let i = 0; i < peaks.length; i++) {
      const x = i * barWidth;
      const isPlayed = x <= progressX;
      ctx.fillStyle = isPlayed ? activeColor : mutedColor;
      ctx.globalAlpha = isPlayed ? 0.95 : 0.35;

      const peak = Math.max(0, Math.min(1, peaks[i]));
      const barHeight = Math.max(1, peak * maxHeight);
      ctx.fillRect(x, centerY - barHeight / 2, Math.max(1, barWidth - gap), barHeight);
    }

    ctx.globalAlpha = 1;

    if (showPlayhead && duration > 0) {
      ctx.strokeStyle = activeColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(progressX, centerY - maxHeight / 2 - 4);
      ctx.lineTo(progressX, centerY + maxHeight / 2 + 4);
      ctx.stroke();

      ctx.fillStyle = resolveCanvasColor(canvas, '--background', '#ffffff') || '#ffffff';
      ctx.beginPath();
      ctx.arc(progressX, centerY, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = activeColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(progressX, centerY, 5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }, [data, progress, duration, showPlayhead, color, height]);

  useEffect(() => {
    draw();

    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', draw);
      return () => window.removeEventListener('resize', draw);
    }

    const observer = new ResizeObserver(() => draw());
    observer.observe(canvas);
    window.addEventListener('resize', draw);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', draw);
    };
  }, [draw]);

  const seekFromClientX = (clientX: number, canvas: HTMLCanvasElement) => {
    if (!onSeek || duration <= 0) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onSeek(ratio * duration);
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    seekFromClientX(e.clientX, e.currentTarget);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (!onSeek || duration <= 0) return;
    const step = 5;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onSeek(Math.min(duration, currentTime + step));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onSeek(Math.max(0, currentTime - step));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onSeek(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      onSeek(duration);
    }
  };

  const percent = Math.round(Math.max(0, Math.min(1, progress)) * 100);

  return (
    <canvas
      ref={canvasRef}
      className={cn(
        'w-full select-none rounded-md',
        onSeek ? 'cursor-pointer' : 'cursor-default',
        className,
      )}
      style={{ height, minHeight: height }}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      tabIndex={onSeek ? 0 : -1}
      role="slider"
      aria-label="Audio waveform"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    />
  );
}

interface MiniWaveformProps {
  data: WaveformData | null;
  className?: string;
  height?: number;
  color?: WaveformColor;
}

export function MiniWaveform({
  data,
  className,
  height = 32,
  color = 'muted',
}: MiniWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const setup = setupCanvas(canvas, height);
    if (!setup) return;
    const { ctx, width, height: h } = setup;

    ctx.clearRect(0, 0, width, h);

    const peaks = data?.peaks?.length ? data.peaks : null;
    const centerY = h / 2;
    const maxHeight = h * 0.42;

    if (!peaks) {
      ctx.strokeStyle = resolveCanvasColor(canvas, '--muted-foreground', '#a1a1aa');
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, centerY);
      ctx.lineTo(width, centerY);
      ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }

    ctx.fillStyle = resolveCanvasColor(
      canvas,
      COLOR_TOKENS[color].token,
      COLOR_TOKENS[color].fallback,
    );
    ctx.globalAlpha = 0.65;

    const barCount = Math.min(peaks.length, 120);
    const bucketSize = peaks.length / barCount;
    const barWidth = width / barCount;

    for (let b = 0; b < barCount; b++) {
      const start = Math.floor(b * bucketSize);
      const end = Math.max(start + 1, Math.floor((b + 1) * bucketSize));
      let peak = 0;
      for (let j = start; j < Math.min(end, peaks.length); j++) {
        peak = Math.max(peak, peaks[j]);
      }
      const barHeight = Math.max(1, Math.min(1, peak) * maxHeight * 2);
      ctx.fillRect(b * barWidth, centerY - barHeight / 2, Math.max(1, barWidth - 0.5), barHeight);
    }

    ctx.globalAlpha = 1;
  }, [data, height, color]);

  useEffect(() => {
    draw();
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', draw);
      return () => window.removeEventListener('resize', draw);
    }
    const observer = new ResizeObserver(() => draw());
    observer.observe(canvas);
    window.addEventListener('resize', draw);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', draw);
    };
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      className={cn('w-full select-none', className)}
      style={{ height, minHeight: height }}
      aria-hidden="true"
    />
  );
}
