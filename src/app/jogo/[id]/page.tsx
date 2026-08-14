// ============================================
// SOBREVIVENTES - Página do Jogo
// ============================================

'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter, useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useGameState } from '@/hooks/useGameState';
import { useRealtime } from '@/hooks/useRealtime';
import { Dice } from '@/components/game/Dice';
import { PlayerHand } from '@/components/game/PlayerHand';
import { GameBoard } from '@/components/game/GameBoard';
import { GameRoom, GameTeam, GameState, BOT_DIFFICULTY_LABELS } from '@/lib/types';
import type { User } from '@supabase/supabase-js';

export default function GamePage() {
  const params = useParams();
  const router = useRouter();
  const roomId = params.id as string;

  const [user, setUser] = useState<User | null>(null);
  const [room, setRoom] = useState<GameRoom | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();

    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    };

    getUser();

    // Buscar sala
    const fetchRoom = async () => {
      const { data: roomData, error } = await supabase
        .from('game_rooms')
        .select('*')
        .eq('id', roomId)
        .single();

      if (error || !roomData) {
        router.push('/');
        return;
      }

      setRoom(roomData);
      setIsLoading(false);
    };

    fetchRoom();

    // Escutar mudanças
    const channel = supabase
      .channel(`game:${roomId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'game_rooms',
          filter: `id=eq.${roomId}`,
        },
        () => {
          fetchRoom();
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [roomId, router]);

  // Hooks de jogo
  const {
    gameState,
    teams,
    currentPlayer,
    isMyTurn,
    isBotTurn,
    diceValue,
    isRolling,
    selectedCardId,
    botThinking,
    initializeGame,
    rollDice,
    selectCard,
    playCard,
    passTurn,
  } = useGameState({
    roomId,
    playerId: user?.id || '',
  });

  // Hook de realtime
  const { isConnected, onlinePlayers, broadcastEvent } = useRealtime({
    roomId,
    playerId: user?.id || '',
  });

  // Inicializar quando a sala carregar
  useEffect(() => {
    if (room && teams.length === 0) {
      // Buscar times
      const fetchTeams = async () => {
        const supabase = createClient();
        const { data: teamsData } = await supabase
          .from('game_teams')
          .select(`
            *,
            players:game_players(*)
          `)
          .eq('room_id', roomId);

        if (teamsData && teamsData.length > 0) {
          initializeGame(teamsData);
        }
      };

      fetchTeams();
    }
  }, [room, teams, roomId, initializeGame]);

  const handleRollDice = () => {
    rollDice();
    broadcastEvent('dice_rolled', { playerId: user?.id });
  };

  const handlePlayCard = () => {
    if (selectedCardId) {
      playCard();
      broadcastEvent('card_played', {
        playerId: user?.id,
        cardId: selectedCardId,
      });
    }
  };

  const handlePassTurn = () => {
    passTurn();
    broadcastEvent('turn_passed', { playerId: user?.id });
  };

  if (isLoading || !room) {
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
          <p className="text-gray-400">Carregando jogo...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      {/* Header */}
      <header className="border-b border-gray-700/50 bg-gray-900/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <motion.button
                className="text-gray-400 hover:text-white"
                whileHover={{ x: -5 }}
                onClick={() => router.push('/')}
              >
                ← Sair
              </motion.button>
              <h1 className="text-lg font-bold text-white">{room.name}</h1>
            </div>

            <div className="flex items-center gap-4">
              {/* Status de conexão */}
              <div className="flex items-center gap-2">
                <div
                  className={`w-2 h-2 rounded-full ${
                    isConnected ? 'bg-green-500' : 'bg-red-500'
                  }`}
                />
                <span className="text-xs text-gray-400">
                  {isConnected ? 'Conectado' : 'Desconectado'}
                </span>
              </div>

              {/* Jogadores online */}
              <div className="text-sm text-gray-400">
                {onlinePlayers.length} online
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Coluna esquerda - Dado e Ações */}
          <div className="lg:col-span-1 space-y-6">
            {/* Dado */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-gray-800 rounded-xl p-6"
            >
              <h3 className="text-lg font-bold text-white mb-4 text-center">
                Dado D20
              </h3>
              <Dice
                isRolling={isRolling}
                value={diceValue}
                onRoll={handleRollDice}
                disabled={!isMyTurn || gameState?.current_phase !== 'draw' || botThinking}
              />

              {/* Indicador de bot pensando */}
              {botThinking && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-4 text-center"
                >
                  <div className="inline-flex items-center gap-2 bg-purple-600/30 px-4 py-2 rounded-full">
                    <motion.span
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    >
                      🤖
                    </motion.span>
                    <span className="text-purple-300 text-sm">Bot pensando...</span>
                  </div>
                </motion.div>
              )}
            </motion.div>

            {/* Ações */}
            {currentPlayer && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-gray-800 rounded-xl p-6"
              >
                <h3 className="text-lg font-bold text-white mb-4">
                  Ações
                </h3>

                {/* Mensagem quando é vez do bot */}
                {isBotTurn && !botThinking && (
                  <div className="text-center py-4 text-gray-400">
                    <p className="text-sm">Aguardando bot jogar...</p>
                  </div>
                )}

                <div className="space-y-3">
                  <motion.button
                    className={`
                      w-full py-3 rounded-xl font-bold
                      ${selectedCardId && isMyTurn && !botThinking
                        ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white'
                        : 'bg-gray-700 text-gray-500 cursor-not-allowed'
                      }
                    `}
                    whileHover={selectedCardId && isMyTurn && !botThinking ? { scale: 1.02 } : {}}
                    whileTap={selectedCardId && isMyTurn && !botThinking ? { scale: 0.98 } : {}}
                    onClick={handlePlayCard}
                    disabled={!selectedCardId || !isMyTurn || botThinking}
                  >
                    🗡️ Jogar Carta
                  </motion.button>

                  <motion.button
                    className={`
                      w-full py-3 rounded-xl font-bold
                      ${isMyTurn && gameState?.current_phase === 'play' && !botThinking
                        ? 'bg-gray-700 text-white hover:bg-gray-600'
                        : 'bg-gray-700 text-gray-500 cursor-not-allowed'
                      }
                    `}
                    whileHover={isMyTurn && !botThinking ? { scale: 1.02 } : {}}
                    whileTap={isMyTurn && !botThinking ? { scale: 0.98 } : {}}
                    onClick={handlePassTurn}
                    disabled={!isMyTurn || gameState?.current_phase !== 'play' || botThinking}
                  >
                    ⏭️ Passar Vez
                  </motion.button>
                </div>
              </motion.div>
            )}

            {/* Informações do jogador */}
            {currentPlayer && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-gray-800 rounded-xl p-6"
              >
                <h3 className="text-lg font-bold text-white mb-4">
                  {currentPlayer.is_bot ? '🤖 Status do Bot' : 'Seu Status'}
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Jogador:</span>
                    <span className="text-white">
                      {currentPlayer.display_name || currentPlayer.username}
                      {currentPlayer.is_bot && (
                        <span className="text-xs text-gray-400 ml-1">
                          ({BOT_DIFFICULTY_LABELS[currentPlayer.bot_difficulty || 'medium']})
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Cartas:</span>
                    <span className="text-white">{currentPlayer.hand.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Time:</span>
                    <span className="text-white">
                      {teams.find(t => t.id === currentPlayer.team_id)?.name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Status:</span>
                    <span className={currentPlayer.is_alive ? 'text-green-400' : 'text-red-400'}>
                      {currentPlayer.is_alive ? 'Vivo' : 'Morto'}
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* Coluna direita - Mesa e Mão */}
          <div className="lg:col-span-2 space-y-6">
            {/* Mesa de jogo */}
            {gameState && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <GameBoard
                  gameState={gameState}
                  teams={teams}
                  currentPlayerId={gameState.current_player_id || ''}
                  onPlayerClick={(playerId) => {
                    console.log('Clicou no jogador:', playerId);
                  }}
                />
              </motion.div>
            )}

            {/* Mão do jogador */}
            {currentPlayer && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-gray-800 rounded-xl p-4"
              >
                <PlayerHand
                  cards={currentPlayer.hand}
                  selectedCardId={selectedCardId}
                  onCardSelect={selectCard}
                  isMyTurn={isMyTurn}
                />
              </motion.div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
