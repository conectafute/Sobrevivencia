// ============================================
// SOBREVIVENTES - Página da Sala de Espera
// ============================================

'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter, useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import {
  GameRoom,
  GameTeam,
  GamePlayer,
  TEAM_COLORS,
  TeamColor,
  BotDifficulty,
  BOT_DIFFICULTY_LABELS,
} from '@/lib/types';
import { createBotPlayer, resetBotCounter } from '@/lib/botAI';
import type { User } from '@supabase/supabase-js';

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const roomCode = params.code as string;

  const [user, setUser] = useState<User | null>(null);
  const [room, setRoom] = useState<GameRoom | null>(null);
  const [teams, setTeams] = useState<GameTeam[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('medium');

  useEffect(() => {
    const supabase = createClient();

    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    };

    getUser();

    // Buscar sala pelo código
    const fetchRoom = async () => {
      const { data: roomData, error: roomError } = await supabase
        .from('game_rooms')
        .select('*')
        .eq('room_code', roomCode)
        .single();

      if (roomError || !roomData) {
        setError('Sala não encontrada');
        setIsLoading(false);
        return;
      }

      setRoom(roomData);

      // Buscar times
      const { data: teamsData } = await supabase
        .from('game_teams')
        .select(`
          *,
          players:game_players(*)
        `)
        .eq('room_id', roomData.id);

      if (teamsData) {
        setTeams(teamsData);
      }

      setIsLoading(false);
    };

    fetchRoom();

    // Escutar mudanças na sala
    const channel = supabase
      .channel(`room:${roomCode}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'game_rooms',
          filter: `room_code=eq.${roomCode}`,
        },
        () => {
          fetchRoom();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'game_teams',
        },
        () => {
          fetchRoom();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'game_players',
        },
        () => {
          fetchRoom();
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [roomCode]);

  const handleJoinTeam = async (teamId: string) => {
    if (!user || !room) return;

    const supabase = createClient();

    // Verificar se já está em um time
    const existingPlayer = teams.flatMap(t => t.players).find(p => p.user_id === user.id);

    if (existingPlayer) {
      // Sair do time atual
      await supabase
        .from('game_players')
        .delete()
        .eq('id', existingPlayer.id);
    }

    // Entrar no novo time
    const { error } = await supabase
      .from('game_players')
      .insert({
        team_id: teamId,
        user_id: user.id,
        hand: [],
        is_alive: true,
        is_ready: false,
      });

    if (error) {
      console.error('Erro ao entrar no time:', error);
    }
  };

  const handleAddBot = async (teamId: string) => {
    if (!room) return;

    const supabase = createClient();
    const team = teams.find(t => t.id === teamId);
    if (!team) return;

    // Verificar se há espaço
    if (team.players.length >= room.players_per_team) {
      alert('Time cheio!');
      return;
    }

    resetBotCounter();

    // Criar bot localmente
    const bot = createBotPlayer(teamId, team.players.length, botDifficulty);

    // Inserir no Supabase
    const { error } = await supabase
      .from('game_players')
      .insert({
        team_id: teamId,
        user_id: bot.user_id,
        hand: [],
        is_alive: true,
        is_ready: true,
      });

    if (error) {
      console.error('Erro ao adicionar bot:', error);
    }
  };

  const handleRemoveBot = async (playerId: string) => {
    const supabase = createClient();

    const { error } = await supabase
      .from('game_players')
      .delete()
      .eq('id', playerId);

    if (error) {
      console.error('Erro ao remover bot:', error);
    }
  };

  const handleStartGame = async () => {
    if (!room) return;

    const supabase = createClient();

    // Verificar se todos os times têm jogadores suficientes
    const allTeamsReady = teams.every(
      team => team.players.length >= room.players_per_team
    );

    if (!allTeamsReady) {
      alert('Todos os times precisam ter jogadores suficientes!');
      return;
    }

    // Atualizar status da sala
    await supabase
      .from('game_rooms')
      .update({ status: 'playing' })
      .eq('id', room.id);

    // Criar estado inicial do jogo
    const { data: gameState, error } = await supabase
      .from('game_state')
      .insert({
        room_id: room.id,
        current_round: 1,
        current_phase: 'setup',
        deck: [],
        discard: [],
        field_cards: [],
        turn_order: [],
      })
      .select()
      .single();

    if (gameState) {
      router.push(`/jogo/${room.id}`);
    }
  };

  const handleLeaveRoom = async () => {
    if (!user || !room) return;

    const supabase = createClient();

    // Remover jogador de todos os times
    await supabase
      .from('game_players')
      .delete()
      .eq('user_id', user.id);

    router.push('/');
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(roomCode);
    alert('Código copiado!');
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
          <p className="text-gray-400">Carregando sala...</p>
        </div>
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-4xl mb-4">❌</p>
          <h2 className="text-2xl font-bold text-white mb-2">Erro</h2>
          <p className="text-gray-400 mb-6">{error || 'Sala não encontrada'}</p>
          <motion.button
            className="px-6 py-3 bg-yellow-500 text-black font-bold rounded-lg hover:bg-yellow-400"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => router.push('/')}
          >
            Voltar ao Lobby
          </motion.button>
        </div>
      </div>
    );
  }

  const isHost = user?.id === room.host_id;
  const allPlayers = teams.flatMap(t => t.players);
  const totalPlayers = allPlayers.length;
  const maxPlayers = room.max_teams * room.players_per_team;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      {/* Header */}
      <header className="border-b border-gray-700/50 bg-gray-900/50 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <motion.button
              className="text-gray-400 hover:text-white"
              whileHover={{ x: -5 }}
              onClick={() => router.push('/')}
            >
              ← Voltar
            </motion.button>

            <div className="text-center">
              <h1 className="text-xl font-bold text-white">{room.name}</h1>
              <div className="flex items-center gap-2 justify-center mt-1">
                <span className="text-sm text-gray-400">Código:</span>
                <button
                  className="bg-yellow-500 text-black font-bold px-3 py-1 rounded text-sm hover:bg-yellow-400"
                  onClick={handleCopyCode}
                >
                  {roomCode}
                </button>
              </div>
            </div>

            <div className="text-sm text-gray-400">
              {totalPlayers}/{maxPlayers} jogadores
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Status */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="inline-flex items-center gap-2 bg-gray-800 px-4 py-2 rounded-full">
            <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse" />
            <span className="text-white">Aguardando jogadores...</span>
          </div>
        </motion.div>

        {/* Controle de Bots */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-800 rounded-xl p-4 mb-6"
        >
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <span className="text-2xl">🤖</span>
              <span className="text-white font-medium">Dificuldade dos Bots:</span>
            </div>
            <div className="flex gap-2">
              {(Object.keys(BOT_DIFFICULTY_LABELS) as BotDifficulty[]).map((diff) => (
                <button
                  key={diff}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    botDifficulty === diff
                      ? 'bg-yellow-500 text-black'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                  onClick={() => setBotDifficulty(diff)}
                >
                  {BOT_DIFFICULTY_LABELS[diff]}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Times */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {teams.map((team, index) => (
            <motion.div
              key={team.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-gray-800 rounded-xl p-4 border-2 hover:border-yellow-500 transition-colors"
              style={{
                borderColor: TEAM_COLORS[team.color as TeamColor] || '#3B82F6',
              }}
            >
              {/* Header do time */}
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                  style={{
                    backgroundColor: TEAM_COLORS[team.color as TeamColor] || '#3B82F6',
                  }}
                >
                  {team.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-bold text-white">{team.name}</h3>
                  <p className="text-xs text-gray-400">
                    {team.players.length}/{room.players_per_team} jogadores
                  </p>
                </div>
              </div>

              {/* Jogadores */}
              <div className="space-y-2 mb-4">
                {team.players.map((player) => (
                  <div
                    key={player.id}
                    className="flex items-center gap-2 bg-gray-700 rounded-lg p-2"
                  >
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                      style={{
                        backgroundColor: TEAM_COLORS[team.color as TeamColor] || '#3B82F6',
                      }}
                    >
                      {player.is_bot ? '🤖' : player.username?.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm text-white truncate flex-1">
                      {player.display_name || player.username}
                      {player.is_bot && (
                        <span className="text-xs text-gray-400 ml-1">
                          ({BOT_DIFFICULTY_LABELS[player.bot_difficulty || 'medium']})
                        </span>
                      )}
                    </span>
                    {player.user_id === user?.id && (
                      <span className="text-xs text-yellow-400">(você)</span>
                    )}
                    {player.is_bot && (
                      <button
                        className="text-red-400 hover:text-red-300 text-xs"
                        onClick={() => handleRemoveBot(player.id)}
                        title="Remover bot"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}

                {/* Slots vazios */}
                {Array.from({ length: room.players_per_team - team.players.length }).map((_, i) => (
                  <div
                    key={`empty-${i}`}
                    className="border-2 border-dashed border-gray-600 rounded-lg p-2 text-center text-gray-500 text-sm"
                  >
                    Aguardando...
                  </div>
                ))}
              </div>

              {/* Botões de ação */}
              <div className="space-y-2">
                {team.players.length < room.players_per_team && (
                  <>
                    <motion.button
                      className="w-full py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm font-medium"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleJoinTeam(team.id)}
                    >
                      Entrar neste time
                    </motion.button>
                    <motion.button
                      className="w-full py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleAddBot(team.id)}
                    >
                      🤖 Adicionar Bot
                    </motion.button>
                  </>
                )}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Ações */}
        <div className="flex justify-center gap-4">
          {isHost && (
            <motion.button
              className="px-8 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold rounded-xl text-lg"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleStartGame}
              disabled={totalPlayers < 2}
            >
              🎮 Iniciar Jogo
            </motion.button>
          )}

          <motion.button
            className="px-6 py-3 bg-gray-700 text-white font-medium rounded-xl hover:bg-gray-600"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleLeaveRoom}
          >
            Sair da Sala
          </motion.button>
        </div>

        {/* Regras */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-8 bg-gray-800/50 rounded-xl p-6"
        >
          <h3 className="text-lg font-bold text-white mb-4">Regras Rápidas</h3>
          <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-300">
            <div>
              <p>• Distribua 1 carta para cada jogador</p>
              <p>• Rode o dado D20 para comprar cartas</p>
              <p>• 1, 5, 10 = 1 carta | 15, 20 = 2 cartas</p>
            </div>
            <div>
              <p>• Use cartas para atacar ou defender</p>
              <p>• Último time vivo vence!</p>
              <p>• Cada carta tem habilidades únicas</p>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
