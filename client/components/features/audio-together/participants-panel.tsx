'use client';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Crown, Shield, User, UserX, Ban } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { AudioParticipant, ParticipantRole } from '@/types/audio';

interface ParticipantsPanelProps {
  participants: AudioParticipant[];
  localParticipant: AudioParticipant | null;
  isHost: boolean;
  onKick: (socketId: string) => void;
  onBan: (socketId: string) => void;
  onPromote: (socketId: string) => void;
  className?: string;
}

const ROLE_ICONS: Record<ParticipantRole, React.ReactNode> = {
  host: <Crown className="h-3.5 w-3.5 text-amber-500" />,
  admin: <Shield className="h-3.5 w-3.5 text-blue-500" />,
  listener: <User className="h-3.5 w-3.5 text-muted-foreground" />,
};

const ROLE_LABEL_KEYS: Record<ParticipantRole, string> = {
  host: 'roleHost',
  admin: 'roleAdmin',
  listener: 'roleListener',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function ParticipantsPanel({
  participants,
  localParticipant,
  isHost,
  onKick,
  onBan,
  onPromote,
  className,
}: ParticipantsPanelProps) {
  const t = useTranslations('audioTogether');

  const sortedParticipants = [...participants].sort((a, b) => {
    const roleOrder: Record<ParticipantRole, number> = { host: 0, admin: 1, listener: 2 };
    const diff = roleOrder[a.role] - roleOrder[b.role];
    return diff !== 0 ? diff : a.joinedAt - b.joinedAt;
  });

  return (
    <div className={cn('flex h-full flex-col overflow-hidden rounded-xl border bg-card', className)}>
      <div className="flex items-center justify-between border-b p-3">
        <h3 className="font-medium">
          {t('listeners')} ({participants.length})
        </h3>
        {isHost && (
          <span className="text-xs text-muted-foreground">{t('hostControls')}</span>
        )}
      </div>

      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
        {sortedParticipants.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {t('noListeners')}
          </p>
        ) : (
          sortedParticipants.map((participant) => {
            const isLocal = participant.socketId === localParticipant?.socketId;
            const canManage = isHost && !isLocal && participant.role !== 'host';

            return (
              <div
                key={participant.socketId}
                className={cn(
                  'flex items-center gap-2 rounded-lg p-2 transition-colors',
                  isLocal && 'bg-primary/10 ring-1 ring-primary/20',
                  canManage && 'hover:bg-muted/50',
                )}
              >
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-medium text-primary">
                  {getInitials(participant.displayName)}
                </div>

                <div className="flex min-w-0 flex-1 items-center gap-1.5">
                  <span className="truncate text-sm font-medium">
                    {participant.displayName}
                  </span>
                  {isLocal && (
                    <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">
                      {t('you')}
                    </span>
                  )}
                  <span
                    className={cn(
                      'inline-flex flex-shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px]',
                      participant.role === 'host' && 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
                      participant.role === 'admin' && 'bg-blue-500/15 text-blue-700 dark:text-blue-300',
                      participant.role === 'listener' && 'bg-muted text-muted-foreground',
                    )}
                    title={t(ROLE_LABEL_KEYS[participant.role])}
                  >
                    {ROLE_ICONS[participant.role]}
                    <span>{t(ROLE_LABEL_KEYS[participant.role])}</span>
                  </span>
                </div>

                {canManage && (
                  <div className="flex flex-shrink-0 items-center gap-0.5">
                    {participant.role === 'listener' && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => onPromote(participant.socketId)}
                        title={t('promoteToAdmin')}
                        aria-label={t('promoteToAdmin')}
                      >
                        <Shield className="h-3.5 w-3.5" />
                      </Button>
                    )}

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => onKick(participant.socketId)}
                      title={t('kick')}
                      aria-label={t('kick')}
                    >
                      <UserX className="h-3.5 w-3.5 text-orange-500" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:bg-destructive/10"
                      onClick={() => onBan(participant.socketId)}
                      title={t('ban')}
                      aria-label={t('ban')}
                    >
                      <Ban className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

interface MobileParticipantsSheetProps {
  open: boolean;
  onClose: () => void;
  participants: AudioParticipant[];
  localParticipant: AudioParticipant | null;
  isHost: boolean;
  onKick: (socketId: string) => void;
  onBan: (socketId: string) => void;
  onPromote: (socketId: string) => void;
}

export function MobileParticipantsSheet({
  open,
  onClose,
  participants,
  localParticipant,
  isHost,
  onKick,
  onBan,
  onPromote,
}: MobileParticipantsSheetProps) {
  const t = useTranslations('audioTogether');

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      <div className="flex justify-center pt-2">
        <div className="h-1 w-10 rounded-full bg-muted" />
      </div>

      <div className="flex items-center justify-between border-b p-4">
        <h2 className="font-semibold">
          {t('listeners')} ({participants.length})
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full p-2 hover:bg-muted"
          aria-label={t('close')}
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-4">
        {participants.map((participant) => {
          const isLocal = participant.socketId === localParticipant?.socketId;
          const canManage = isHost && !isLocal && participant.role !== 'host';

          return (
            <div
              key={participant.socketId}
              className={cn(
                'flex items-center gap-3 rounded-lg p-3',
                isLocal && 'bg-primary/10 ring-1 ring-primary/20',
              )}
            >
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/20 font-medium text-primary">
                {getInitials(participant.displayName)}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{participant.displayName}</p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  {isLocal && (
                    <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">
                      {t('you')}
                    </span>
                  )}
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">
                    {t(ROLE_LABEL_KEYS[participant.role])}
                  </span>
                </div>
              </div>

              {canManage && participant.role === 'listener' && (
                <button
                  type="button"
                  onClick={() => onPromote(participant.socketId)}
                  className="rounded bg-blue-500/15 px-3 py-1.5 text-xs text-blue-700 hover:bg-blue-500/25 dark:text-blue-300"
                >
                  {t('promote')}
                </button>
              )}
              {canManage && (
                <button
                  type="button"
                  onClick={() => onBan(participant.socketId)}
                  className="rounded bg-destructive/10 px-2 py-1.5 text-xs text-destructive hover:bg-destructive/20"
                  aria-label={t('ban')}
                >
                  <Ban className="h-3.5 w-3.5" />
                </button>
              )}
              {canManage && participant.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => onKick(participant.socketId)}
                  className="rounded bg-orange-500/10 px-2 py-1.5 text-xs text-orange-600 hover:bg-orange-500/20"
                  aria-label={t('kick')}
                >
                  <UserX className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
