// ============================================
// SOBREVIVENTES - Lista de Salas
// ============================================

'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { GameRoom } from '@/lib/types';
import { useRouter } from 'next/navigation';

interface RoomListProps {
  onJoinRoom: (roomCode: string) => void;
}

export function RoomList({ onJoinRoom }: RoomListProps) {
  const [rooms, setRooms] = useState<GameRoom[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [roomCode, setRoomCode] = useState('');
  const router = useRouter();

  useEffect(() => {
    fetchRooms();

    // Escutar novas salas em tempo real
    const supabase = createClient();
    const channel = supabase
      .channel('rooms-list')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'game_rooms',
        },
        () => {
          fetchRooms();
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, []);

  const fetchRooms = async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('game_rooms')
      .select('*')
      .eq('status', 'waiting')
      .order('created_at', { ascending: false })
      .limit(20);

    if (data) {
      setRooms(data);
    }
    setIsLoading(false);
  };

  const handleJoinByCode = () => {
    if (roomCode.trim()) {
      onJoinRoom(roomCode.trim().toUpperCase());
    }
  };

  return (
    <div className="space-y-6">
      {/* Entrar por código */}
      <div className="bg-gray-800 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4">
          Entrar com Código
        </h3>
        <div className="flex gap-3">
          <input
            type="text"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
            placeholder="CÓDIGO DA SALA"
            className="flex-1 bg-gray-700 text-white px-4 py-3 rounded-lg text-center text-lg font-mono tracking-widest placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-yellow-500"
            maxLength={6}
          />
          <motion.button
            className="px-6 py-3 bg-yellow-500 text-black font-bold rounded-lg hover:bg-yellow-400"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleJoinByCode}
            disabled={!roomCode.trim()}
          >
            Entrar
          </motion.button>
        </div>
      </div>

      {/* Lista de salas */}
      <div className="bg-gray-800 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4">
          Salas Disponíveis
        </h3>

        {isLoading ? (
          <div className="text-center py-8">
            <div className="animate-spin w-8 h-8 border-2 border-yellow-500 border-t-transparent rounded-full mx-auto" />
            <p className="text-gray-400 mt-4">Carregando salas...</p>
          </div>
        ) : rooms.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <p className="text-4xl mb-2">🏠</p>
            <p>Nenhuma sala disponível</p>
            <p className="text-sm mt-2">Crie uma nova sala para jogar!</p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {rooms.map((room) => (
                <motion.div
                  key={room.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="bg-gray-700 rounded-lg p-4 hover:bg-gray-600 transition-colors cursor-pointer"
                  onClick={() => onJoinRoom(room.room_code)}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-white">{room.name}</h4>
                      <p className="text-sm text-gray-400">
                        {room.max_teams} times • {room.players_per_team} jogadores/time
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="inline-block bg-yellow-500 text-black text-xs font-bold px-2 py-1 rounded">
                        {room.room_code}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
