// ============================================
// SOBREVIVENTES - Hook de Realtime
// ============================================

'use client';

import { useEffect, useCallback, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { RealtimeChannel } from '@supabase/supabase-js';

interface UseRealtimeProps {
  roomId: string;
  playerId: string;
}

interface UseRealtimeReturn {
  isConnected: boolean;
  onlinePlayers: string[];
  broadcastEvent: (event: string, payload: Record<string, unknown>) => void;
  onEvent: (event: string, callback: (payload: Record<string, unknown>) => void) => () => void;
}

export function useRealtime({
  roomId,
  playerId,
}: UseRealtimeProps): UseRealtimeReturn {
  const [isConnected, setIsConnected] = useState(false);
  const [onlinePlayers, setOnlinePlayers] = useState<string[]>([]);
  const [channel, setChannel] = useState<RealtimeChannel | null>(null);
  const [eventCallbacks, setEventCallbacks] = useState<Map<string, Set<(payload: Record<string, unknown>) => void>>>(new Map());

  useEffect(() => {
    const supabase = createClient();

    // Criar canal para a sala
    const gameChannel = supabase.channel(`room:${roomId}`, {
      config: {
        presence: {
          key: playerId,
        },
      },
    });

    // Lidar com presença (jogadores online)
    gameChannel
      .on('presence', { event: 'sync' }, () => {
        const state = gameChannel.presenceState();
        const players = Object.keys(state);
        setOnlinePlayers(players);
      })
      .on('presence', { event: 'join' }, ({ key }) => {
        setOnlinePlayers(prev => [...prev, key]);
      })
      .on('presence', { event: 'leave' }, ({ key }) => {
        setOnlinePlayers(prev => prev.filter(p => p !== key));
      });

    // Lidar com broadcast (eventos do jogo)
    gameChannel.on('broadcast', { event: 'game_event' }, ({ payload }) => {
      const eventType = payload.event as string;
      const callbacks = eventCallbacks.get(eventType);
      if (callbacks) {
        callbacks.forEach(callback => callback(payload.data as Record<string, unknown>));
      }
    });

    // Conectar
    gameChannel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        setIsConnected(true);

        // Registrar presença
        await gameChannel.track({
          user_id: playerId,
          online_at: new Date().toISOString(),
        });
      }
    });

    setChannel(gameChannel);

    return () => {
      if (gameChannel) {
        gameChannel.unsubscribe();
      }
    };
  }, [roomId, playerId]);

  // Broadcast evento
  const broadcastEvent = useCallback(
    (event: string, payload: Record<string, unknown>) => {
      if (channel) {
        channel.send({
          type: 'broadcast',
          event: 'game_event',
          payload: {
            event,
            data: payload,
            player_id: playerId,
            timestamp: Date.now(),
          },
        });
      }
    },
    [channel, playerId]
  );

  // Registrar callback para evento
  const onEvent = useCallback(
    (event: string, callback: (payload: Record<string, unknown>) => void) => {
      setEventCallbacks(prev => {
        const newMap = new Map(prev);
        const callbacks = newMap.get(event) || new Set();
        callbacks.add(callback);
        newMap.set(event, callbacks);
        return newMap;
      });

      // Retornar função para remover o callback
      return () => {
        setEventCallbacks(prev => {
          const newMap = new Map(prev);
          const callbacks = newMap.get(event);
          if (callbacks) {
            callbacks.delete(callback);
          }
          return newMap;
        });
      };
    },
    []
  );

  return {
    isConnected,
    onlinePlayers,
    broadcastEvent,
    onEvent,
  };
}
