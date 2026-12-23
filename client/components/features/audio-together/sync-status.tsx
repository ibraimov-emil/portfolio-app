'use client';

import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';
import type { SyncInfo, SyncStatus } from '@/types/audio';

interface SyncStatusProps {
  syncInfo: SyncInfo;
  className?: string;
  showDetails?: boolean;
  onRecalibrate?: () => void;
}

const STATUS_CONFIG: Record<
  SyncStatus,
  { key: string; color: string; dot: string; ring: string }
> = {
  synced: {
    key: 'statusSynced',
    color: 'text-emerald-600 dark:text-emerald-400',
    dot: 'bg-emerald-500',
    ring: 'bg-emerald-500/10',
  },
  syncing: {
    key: 'statusSyncing',
    color: 'text-amber-600 dark:text-amber-400',
    dot: 'bg-amber-500',
    ring: 'bg-amber-500/10',
  },
  drift: {
    key: 'statusDrift',
    color: 'text-orange-600 dark:text-orange-400',
    dot: 'bg-orange-500',
    ring: 'bg-orange-500/10',
  },
  calibrating: {
    key: 'statusCalibrating',
    color: 'text-blue-600 dark:text-blue-400',
    dot: 'bg-blue-500',
    ring: 'bg-blue-500/10',
  },
  disconnected: {
    key: 'statusDisconnected',
    color: 'text-red-600 dark:text-red-400',
    dot: 'bg-red-500',
    ring: 'bg-red-500/10',
  },
};

export function SyncStatus({
  syncInfo,
  className,
  showDetails = false,
  onRecalibrate,
}: SyncStatusProps) {
  const t = useTranslations('audioTogether');
  const config = STATUS_CONFIG[syncInfo.status] ?? STATUS_CONFIG.disconnected;

  if (!showDetails) {
    return (
      <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium', config.color, className)}>
        <span className={cn('h-2 w-2 rounded-full', config.dot)} aria-hidden="true" />
        <span>{t(config.key)}</span>
      </span>
    );
  }

  return (
    <div className={cn('flex flex-col gap-2 text-xs', className)}>
      <div className={cn('inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5', config.ring)}>
        <span className={cn('h-2 w-2 rounded-full', config.dot)} aria-hidden="true" />
        <span className={cn('font-medium', config.color)}>{t(config.key)}</span>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground">
        <div>
          <span className="font-medium">{t('offset')}:</span>
          <span className="ml-1 font-mono tabular-nums">{syncInfo.offset.toFixed(1)} ms</span>
        </div>
        <div>
          <span className="font-medium">{t('rtt')}:</span>
          <span className="ml-1 font-mono tabular-nums">{syncInfo.rtt.toFixed(0)} ms</span>
        </div>
        {syncInfo.drift !== undefined && (
          <div
            className="col-span-2"
            style={{
              color: Math.abs(syncInfo.drift) > 0.05 ? 'var(--destructive)' : 'inherit',
            }}
          >
            <span className="font-medium">{t('drift')}:</span>
            <span className="ml-1 font-mono tabular-nums">
              {syncInfo.drift > 0 ? '+' : ''}
              {syncInfo.drift.toFixed(3)} s
            </span>
          </div>
        )}
        <div>
          <span className="font-medium">{t('lastSync')}:</span>
          <span className="ml-1 font-mono tabular-nums">
            {syncInfo.lastSync > 0
              ? `${Math.max(0, Math.floor((Date.now() - syncInfo.lastSync) / 1000))}s`
              : '—'}
          </span>
        </div>
      </div>

      {syncInfo.status !== 'synced' && onRecalibrate && (
        <button
          type="button"
          onClick={onRecalibrate}
          className="w-fit rounded border px-3 py-1.5 text-xs transition-colors hover:bg-muted"
        >
          {t('recalibrate')}
        </button>
      )}
    </div>
  );
}

export function SyncIndicator({ status, className }: { status: SyncStatus; className?: string }) {
  const t = useTranslations('audioTogether');
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.disconnected;

  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-medium', config.color, className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', config.dot)} aria-hidden="true" />
      <span>{t(config.key)}</span>
    </span>
  );
}

interface ConnectionQualityProps {
  rtt: number;
  className?: string;
}

export function ConnectionQuality({ rtt, className }: ConnectionQualityProps) {
  const label =
    rtt < 50 ? 'Excellent' : rtt < 150 ? 'Good' : rtt < 300 ? 'Fair' : 'Poor';
  const color =
    rtt < 150
      ? 'bg-emerald-500'
      : rtt < 300
        ? 'bg-amber-500'
        : 'bg-red-500';

  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs', className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', color)} aria-hidden="true" />
      <span>{label}</span>
      <span className="font-mono text-muted-foreground">{rtt.toFixed(0)}ms</span>
    </span>
  );
}
