// ============================================
// SOBREVIVENTES - Página Principal (Lobby)
// ============================================

'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { RoomList } from '@/components/lobby/RoomList';
import { CreateRoom } from '@/components/lobby/CreateRoom';
import { User } from '@supabase/supabase-js';

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'list' | 'create'>('list');
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();

    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
      setIsLoading(false);
    };

    getUser();

    // Escutar mudanças de autenticação
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const handleJoinRoom = (roomCode: string) => {
    router.push(`/sala/${roomCode}`);
  };

  const handleCreateRoom = async (roomData: {
    name: string;
    maxTeams: number;
    playersPerTeam: number;
  }) => {
    const supabase = createClient();

    // Gerar código único
    const generateCode = () => {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let code = '';
      for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return code;
    };

    const roomCode = generateCode();

    // Criar sala
    const { data, error } = await supabase
      .from('game_rooms')
      .insert({
        name: roomData.name,
        host_id: user?.id,
        room_code: roomCode,
        max_teams: roomData.maxTeams,
        players_per_team: roomData.playersPerTeam,
        status: 'waiting',
      })
      .select()
      .single();

    if (data) {
      router.push(`/sala/${roomCode}`);
    }
  };

  const handleLogin = async () => {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: 'github',
      options: {
        redirectTo: `${window.location.origin}/`,
      },
    });
  };

  const handleQuickPlay = () => {
    // Criar sala rápida
    handleCreateRoom({
      name: `Partida Rápida ${Date.now().toString(36).slice(-4).toUpperCase()}`,
      maxTeams: 2,
      playersPerTeam: 2,
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <motion.div
            className="text-6xl mb-4"
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          >
            🃏
          </motion.div>
          <p className="text-gray-400">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      {/* Header */}
      <header className="border-b border-gray-700/50 bg-gray-900/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🃏</span>
              <h1 className="text-2xl font-bold text-white">
                Sobreviventes
              </h1>
            </div>

            <div className="flex items-center gap-4">
              {user ? (
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-400">
                    Olá, {user.user_metadata?.full_name || user.email?.split('@')[0]}
                  </span>
                  <motion.button
                    className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => createClient().auth.signOut()}
                  >
                    Sair
                  </motion.button>
                </div>
              ) : (
                <motion.button
                  className="px-4 py-2 bg-yellow-500 text-black font-bold rounded-lg hover:bg-yellow-400"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleLogin}
                >
                  Entrar
                </motion.button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Sobreviventes
          </h2>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto">
            O jogo de cartas onde só o último time sobrevive!
            Use estratégias, ataque seus inimigos e seja o último a permanecer de pé.
          </p>
        </motion.div>

        {/* Quick Play Button */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center mb-8"
        >
          <motion.button
            className="px-8 py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold text-xl rounded-xl shadow-lg hover:shadow-xl"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleQuickPlay}
          >
            🎮 Jogo Rápido
          </motion.button>
        </motion.div>

        {/* Tabs */}
        <div className="flex justify-center gap-4 mb-8">
          <motion.button
            className={`px-6 py-3 rounded-xl font-medium transition-colors ${
              activeTab === 'list'
                ? 'bg-yellow-500 text-black'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveTab('list')}
          >
            🏠 Salas Disponíveis
          </motion.button>
          <motion.button
            className={`px-6 py-3 rounded-xl font-medium transition-colors ${
              activeTab === 'create'
                ? 'bg-yellow-500 text-black'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveTab('create')}
          >
            ➕ Criar Sala
          </motion.button>
        </div>

        {/* Content */}
        <AnimatePresence mode="wait">
          {activeTab === 'list' ? (
            <motion.div
              key="list"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
            >
              <RoomList onJoinRoom={handleJoinRoom} />
            </motion.div>
          ) : (
            <motion.div
              key="create"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-md mx-auto"
            >
              <CreateRoom onCreateRoom={handleCreateRoom} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* How to Play */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-12 bg-gray-800/50 rounded-2xl p-8"
        >
          <h3 className="text-2xl font-bold text-white mb-6 text-center">
            Como Jogar
          </h3>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-4xl mb-3">🎯</div>
              <h4 className="font-bold text-white mb-2">1. Objetivo</h4>
              <p className="text-gray-400 text-sm">
                Seja o último time vivo! Elimine os outros times usando suas cartas.
              </p>
            </div>
            <div className="text-center">
              <div className="text-4xl mb-3">🎲</div>
              <h4 className="font-bold text-white mb-2">2. Rodadas</h4>
              <p className="text-gray-400 text-sm">
                Role o dado D20 para comprar cartas. Valores 1, 5, 10 = 1 carta. 15, 20 = 2 cartas.
              </p>
            </div>
            <div className="text-center">
              <div className="text-4xl mb-3">🃏</div>
              <h4 className="font-bold text-white mb-2">3. Cartas</h4>
              <p className="text-gray-400 text-sm">
                Use cartas para atacar, defender ou usar habilidades especiais.
              </p>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
