// ============================================
// SOBREVIVENTES - Mesa de Jogo
// ============================================

'use client';

import { motion } from 'framer-motion';
import { GamePlayer, GameTeam, GameState, TEAM_COLORS, TeamColor, BOT_DIFFICULTY_LABELS } from '@/lib/types';
import { Card } from './Card';

interface GameBoardProps {
  gameState: GameState;
  teams: GameTeam[];
  currentPlayerId: string;
  onPlayerClick: (playerId: string) => void;
}

export function GameBoard({
  gameState,
  teams,
  currentPlayerId,
  onPlayerClick,
}: GameBoardProps) {
  const aliveTeams = teams.filter(t => t.is_alive);

  return (
    <div className="w-full bg-gradient-to-br from-green-900 to-green-950 rounded-2xl p-6 shadow-2xl">
      {/* Header do jogo */}
      <div className="flex justify-between items-center mb-6">
        <div className="text-white">
          <h2 className="text-xl font-bold">Rodada {gameState.current_round}</h2>
          <p className="text-sm text-gray-300">
            Fase: {gameState.current_phase === 'draw' ? 'Compra' :
                   gameState.current_phase === 'play' ? 'Jogada' :
                   gameState.current_phase === 'combat' ? 'Combate' : 'Fim'}
          </p>
        </div>
        <div className="text-white text-right">
          <p className="text-sm text-gray-300">Cartas no baralho</p>
          <p className="text-2xl font-bold">{gameState.deck.length}</p>
        </div>
      </div>

      {/* Times */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {aliveTeams.map(team => (
          <motion.div
            key={team.id}
            className={`
              rounded-xl p-4 border-2
              ${team.is_alive ? 'border-opacity-100' : 'border-opacity-30 opacity-50'}
            `}
            style={{
              borderColor: TEAM_COLORS[team.color as TeamColor] || '#3B82F6',
              backgroundColor: `${TEAM_COLORS[team.color as TeamColor] || '#3B82F6'}20`,
            }}
            animate={team.is_alive ? {} : { opacity: 0.5 }}
          >
            {/* Header do time */}
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-white">{team.name}</h3>
              <span className="text-sm text-gray-300">
                {team.players.filter(p => p.is_alive).length}/{team.players.length}
              </span>
            </div>

            {/* Jogadores */}
            <div className="space-y-2">
              {team.players.map(player => (
                <motion.div
                  key={player.id}
                  className={`
                    flex items-center gap-2 p-2 rounded-lg cursor-pointer
                    ${player.is_alive ? 'bg-white/10 hover:bg-white/20' : 'bg-gray-800 opacity-50'}
                    ${player.id === currentPlayerId ? 'ring-2 ring-yellow-400' : ''}
                  `}
                  onClick={() => onPlayerClick(player.id)}
                  whileHover={player.is_alive ? { scale: 1.02 } : {}}
                  whileTap={player.is_alive ? { scale: 0.98 } : {}}
                >
                  {/* Avatar */}
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold"
                    style={{
                      backgroundColor: TEAM_COLORS[team.color as TeamColor] || '#3B82F6',
                    }}
                  >
                    {player.is_bot ? '🤖' : player.username.charAt(0).toUpperCase()}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {player.display_name || player.username}
                      {player.is_bot && (
                        <span className="text-xs text-gray-400 ml-1">
                          ({BOT_DIFFICULTY_LABELS[player.bot_difficulty || 'medium']})
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-gray-400">
                      {player.hand.length} cartas
                    </p>
                  </div>

                  {/* Status */}
                  {player.id === currentPlayerId && (
                    <span className="text-yellow-400 text-xs font-medium">
                      Vez
                    </span>
                  )}
                  {!player.is_alive && (
                    <span className="text-red-400 text-xs">💀</span>
                  )}
                </motion.div>
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Cartas no campo */}
      {gameState.field_cards.length > 0 && (
        <div className="mt-6">
          <h3 className="text-lg font-bold text-white mb-3">Cartas no Campo</h3>
          <div className="flex flex-wrap gap-3">
            {gameState.field_cards.map((fieldCard, index) => (
              <motion.div
                key={`${fieldCard.card.instance_id}-${index}`}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card
                  card={fieldCard.card}
                  size="small"
                  isPlayable={false}
                />
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Pilha de descarte */}
      {gameState.discard.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-medium text-gray-400 mb-2">
            Descarte ({gameState.discard.length})
          </h3>
          <div className="flex gap-2">
            {gameState.discard.slice(-3).map((card, index) => (
              <div
                key={card.instance_id}
                className="w-12 h-16 bg-gray-700 rounded-lg flex items-center justify-center text-lg"
                style={{
                  transform: `rotate(${(index - 1) * 5}deg)`,
                }}
              >
                {card.definition.emoji}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
