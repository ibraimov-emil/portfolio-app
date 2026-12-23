'use client';

import { useState, useEffect, useCallback } from 'react';
import { Container } from '@/components/shared/container';
import { Title } from '@/components/shared/title';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Music, Users, Lock, Globe, Plus, Search, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import {
  CreateRoomModal,
  JoinRoomModal,
} from '@/components/features/audio-together/room-header';
import { audioRoomApi } from '@/lib/socket';
import type { AudioRoom } from '@/types/audio';

interface RoomCardProps {
  room: AudioRoom;
  onJoin: (roomId: string) => void;
  t: ReturnType<typeof useTranslations>;
}

function RoomCard({ room, onJoin, t }: RoomCardProps) {
  return (
    <Card className="h-full hover:shadow-md transition-shadow cursor-pointer" onClick={() => onJoin(room.slug || room.id)}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg">{room.name}</CardTitle>
            <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
              <span className="flex items-center gap-1">
                <Users className="h-3.5 w-3.5" />
                {room.maxUsers} {t('maxListeners')}
              </span>
              <span className="flex items-center gap-1">
                {room.isPublic ? (
                  <>
                    <Globe className="h-3.5 w-3.5" />
                    {t('publicRoom')}
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" />
                    {t('privateRoom')}
                  </>
                )}
              </span>
            </p>
          </div>
          <Music className="h-6 w-6 text-muted-foreground/50" />
        </div>
        {room.description && (
          <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{room.description}</p>
        )}
      </CardHeader>
      <CardContent className="pt-0">
        <Button className="w-full justify-between" variant="outline">
          {t('joinRoom')}
          <ChevronRight className="h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  );
}

export default function AudioTogetherLobbyPage() {
  const t = useTranslations('audioTogether');
  const [rooms, setRooms] = useState<AudioRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);

  // Fetch rooms on mount
  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const response = await audioRoomApi.list({ pageSize: 20, sort: 'createdAt:desc' });
        setRooms(response.data);
      } catch (error) {
        console.error('Failed to fetch rooms:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchRooms();
  }, []);

  const handleCreateRoom = useCallback(async (input: {
    name: string;
    description?: string;
    isPublic: boolean;
    password?: string;
    maxUsers: number;
  }) => {
    setCreating(true);
    try {
      const response = await audioRoomApi.create(input);
      const newRoom = response.data;
      setRooms(prev => [newRoom, ...prev]);
      setShowCreate(false);
      // Navigate to the room. For private rooms pass the password along so
      // the creator joins straight away instead of hitting the password gate.
      const slug = newRoom.slug || newRoom.id;
      const query = !input.isPublic && input.password
        ? `?password=${encodeURIComponent(input.password)}`
        : '';
      window.location.href = `/practice/audio-together/r/${encodeURIComponent(slug)}${query}`;
    } catch (error) {
      console.error('Create room error:', error);
      throw error;
    } finally {
      setCreating(false);
    }
  }, []);

  const handleJoinRoom = useCallback(async (roomId: string, password?: string) => {
    setJoining(true);
    try {
      // Accept a raw slug/code or a full room link (possibly with ?password=).
      const trimmed = roomId.trim();
      let normalized = trimmed;
      let resolvedPassword = password || '';

      if (/^https?:\/\//i.test(trimmed)) {
        const url = new URL(trimmed);
        const segments = url.pathname.split('/').filter(Boolean);
        normalized = segments[segments.length - 1] || '';
        if (!resolvedPassword) {
          resolvedPassword = url.searchParams.get('password') || '';
        }
      } else {
        const [pathPart, queryPart] = trimmed.split('?');
        const segments = pathPart.replace(/\/+$/, '').split('/').filter(Boolean);
        normalized = segments[segments.length - 1] || '';
        if (!resolvedPassword && queryPart) {
          resolvedPassword = new URLSearchParams(queryPart).get('password') || '';
        }
      }

      normalized = decodeURIComponent(normalized).trim();
      if (!normalized) throw new Error(t('roomCodeRequired'));

      // Validate the room exists before navigating.
      await audioRoomApi.get(normalized);
      // Password is validated by the socket server on the room page.
      const query = resolvedPassword
        ? `?password=${encodeURIComponent(resolvedPassword)}`
        : '';
      window.location.href = `/practice/audio-together/r/${encodeURIComponent(normalized)}${query}`;
    } catch (error) {
      console.error('Join room error:', error);
      throw error;
    } finally {
      setJoining(false);
    }
  }, [t]);

  return (
    <div className="min-h-screen">
      <Container>
        {/* Hero Section */}
        <section className="mb-12 max-w-4xl">
          <Title text={t('title')} size="2xl" className="font-bold mb-4" />
          <p className="text-muted-foreground text-lg leading-relaxed mb-8">
            {t('subtitle')}
          </p>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Button
              size="lg"
              className="h-20 gap-3 text-left"
              onClick={() => setShowCreate(true)}
            >
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Plus className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="font-medium">{t('createRoom')}</p>
                <p className="text-sm text-muted-foreground">{t('createRoomDesc')}</p>
              </div>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-20 gap-3 text-left"
              onClick={() => setShowJoin(true)}
            >
              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                <Search className="h-6 w-6" />
              </div>
              <div>
                <p className="font-medium">{t('joinRoom')}</p>
                <p className="text-sm text-muted-foreground">{t('joinRoomDesc')}</p>
              </div>
            </Button>
          </div>
        </section>

        {/* Public Rooms */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <Title text={t('publicRooms')} size="xl" className="font-bold" />
            <span className="text-sm text-muted-foreground">
              {rooms.length} {t('roomsFound')}
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map(i => (
                <Card key={i} className="animate-pulse">
                  <CardHeader>
                    <div className="h-6 bg-muted rounded w-3/4" />
                    <div className="h-4 bg-muted rounded w-1/2 mt-2" />
                  </CardHeader>
                  <CardContent>
                    <div className="h-10 bg-muted rounded w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : rooms.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {rooms.map(room => (
                <RoomCard
                  key={room.id}
                  room={room}
                  onJoin={(id) => window.location.href = `/practice/audio-together/r/${id}`}
                  t={t}
                />
              ))}
            </div>
          ) : (
            <Card className="text-center py-12">
              <CardContent>
                <Music className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                <p className="text-muted-foreground mb-4">{t('noPublicRooms')}</p>
                <Button onClick={() => setShowCreate(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  {t('createFirstRoom')}
                </Button>
              </CardContent>
            </Card>
          )}
        </section>
      </Container>

      {/* Modals */}
      <CreateRoomModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreate={handleCreateRoom}
        isLoading={creating}
      />
      <JoinRoomModal
        open={showJoin}
        onClose={() => setShowJoin(false)}
        onJoin={handleJoinRoom}
        isLoading={joining}
      />
    </div>
  );
}