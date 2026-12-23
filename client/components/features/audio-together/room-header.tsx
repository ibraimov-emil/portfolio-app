'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Copy,
  Check,
  Lock,
  Unlock,
  Users,
  LogOut,
  MoreHorizontal,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { AudioRoomState } from '@/types/audio';

interface RoomHeaderProps {
  room: AudioRoomState | null;
  isHost: boolean;
  onCopyLink: () => void;
  onLeave: () => void;
  onSettings?: () => void;
  className?: string;
}

export function RoomHeader({
  room,
  isHost,
  onCopyLink,
  onLeave,
  onSettings,
  className,
}: RoomHeaderProps) {
  const t = useTranslations('audioTogether');
  const [copied, setCopied] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (!room) return null;

  const handleCopy = () => {
    onCopyLink();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={cn('flex flex-col sm:flex-row sm:items-center gap-3 p-4 border-b bg-card', className)}>
      {/* Room Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="font-semibold text-lg truncate">{room.name}</h2>
          {room.isPublic ? (
            <span className={cn('inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300')}>
              <Unlock className="h-3 w-3" />
              {t('publicRoom')}
            </span>
          ) : (
            <span className={cn('inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300')}>
              <Lock className="h-3 w-3" />
              {t('privateRoom')}
            </span>
          )}
          {isHost && (
            <span className={cn('inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300')}>
              <Users className="h-3 w-3" />
              {t('youAreHost')}
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
          <span>{room.userCount}/{room.maxUsers} {t('listeners')}</span>
          {room.currentTrack && (
            <>
              <span className="text-muted-foreground">•</span>
              <span>{t('nowPlaying')}: <span className="font-medium truncate max-w-[200px]">{room.currentTrack.title}</span></span>
            </>
          )}
        </p>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 flex-wrap">
        <Button
          variant="outline"
          size="sm"
          onClick={handleCopy}
          className="gap-1"
          aria-label={t('copyRoomLink')}
        >
          {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
          {copied ? t('copied') : t('shareRoom')}
        </Button>

        {onSettings && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onSettings}
            aria-label={t('roomSettings')}
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        )}

        <Button variant="outline" size="sm" onClick={onLeave}>
          <LogOut className="mr-1 h-4 w-4" />
          {t('leaveRoom')}
        </Button>
      </div>
    </div>
  );
}

// Room creation modal
interface CreateRoomModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (input: {
    name: string;
    description?: string;
    isPublic: boolean;
    password?: string;
    maxUsers: number;
  }) => Promise<void>;
  isLoading?: boolean;
}

export function CreateRoomModal({ open, onClose, onCreate, isLoading }: CreateRoomModalProps) {
  const t = useTranslations('audioTogether');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [password, setPassword] = useState('');
  const [maxUsers, setMaxUsers] = useState(50);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError(t('roomNameRequired'));
      return;
    }

    if (!isPublic && !password.trim()) {
      setError(t('passwordRequired'));
      return;
    }

    try {
      await onCreate({
        name: name.trim(),
        description: description.trim() || undefined,
        isPublic,
        password: isPublic ? undefined : password,
        maxUsers,
      });
      setName('');
      setDescription('');
      setPassword('');
      setIsPublic(true);
      setMaxUsers(50);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create room');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="w-full max-w-md bg-background rounded-xl border p-6 shadow-xl animate-in fade-in zoom-in-95">
        <h3 className="text-xl font-semibold mb-4">{t('createRoom')}</h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">{t('roomName')}</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('roomNamePlaceholder')}
              maxLength={60}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">{t('description')}</label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('descriptionPlaceholder')}
              maxLength={500}
            />
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="isPublic"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="rounded border-input"
            />
            <label htmlFor="isPublic" className="text-sm font-medium cursor-pointer">
              {t('publicRoom')}
            </label>
          </div>

          {!isPublic && (
            <div>
              <label className="block text-sm font-medium mb-1">{t('roomPassword')}</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('passwordPlaceholder')}
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">{t('maxListeners')}: {maxUsers}</label>
            <input
              type="range"
              min="2"
              max="200"
              value={maxUsers}
              onChange={(e) => setMaxUsers(parseInt(e.target.value))}
              className="w-full h-2 bg-muted rounded-lg appearance-none accent-primary"
            />
          </div>

          {error && (
            <p className="text-sm text-red-500">{error}</p>
          )}

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">
              {t('cancel')}
            </Button>
            <Button type="submit" disabled={isLoading} className="flex-1">
              {isLoading ? t('creating') : t('createRoom')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Join by code modal
interface JoinRoomModalProps {
  open: boolean;
  onClose: () => void;
  onJoin: (roomId: string, password?: string) => Promise<void>;
  isLoading?: boolean;
}

export function JoinRoomModal({ open, onClose, onJoin, isLoading }: JoinRoomModalProps) {
  const t = useTranslations('audioTogether');
  const [roomId, setRoomId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!roomId.trim()) {
      setError(t('roomCodeRequired'));
      return;
    }

    try {
      await onJoin(roomId.trim(), password || undefined);
      setRoomId('');
      setPassword('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join room');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="w-full max-w-md bg-background rounded-xl border p-6 shadow-xl animate-in fade-in zoom-in-95">
        <h3 className="text-xl font-semibold mb-4">{t('joinRoom')}</h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">{t('enterRoomCode')}</label>
            <Input
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              placeholder={t('roomCodePlaceholder')}
              maxLength={100}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">{t('roomPassword')}</label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('passwordOptional')}
            />
          </div>

          {error && (
            <p className="text-sm text-red-500">{error}</p>
          )}

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">
              {t('cancel')}
            </Button>
            <Button type="submit" disabled={isLoading} className="flex-1">
              {isLoading ? t('joining') : t('joinRoom')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}