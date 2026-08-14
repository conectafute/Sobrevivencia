// ============================================
// SOBREVIVENTES - Criar Sala
// ============================================

'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import { GAME_CONSTANTS, TeamColor, TEAM_COLORS } from '@/lib/types';

interface CreateRoomProps {
  onCreateRoom: (roomData: {
    name: string;
    maxTeams: number;
    playersPerTeam: number;
  }) => void;
  isLoading?: boolean;
}

export function CreateRoom({ onCreateRoom, isLoading = false }: CreateRoomProps) {
  const [roomName, setRoomName] = useState('');
  const [maxTeams, setMaxTeams] = useState(4);
  const [playersPerTeam, setPlayersPerTeam] = useState(2);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (roomName.trim()) {
      onCreateRoom({
        name: roomName.trim(),
        maxTeams,
        playersPerTeam,
      });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-800 rounded-xl p-6"
    >
      <h3 className="text-lg font-bold text-white mb-6">
        Criar Nova Sala
      </h3>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Nome da sala */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Nome da Sala
          </label>
          <input
            type="text"
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
            placeholder="Ex: Partida Amigável"
            className="w-full bg-gray-700 text-white px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500"
            required
          />
        </div>

        {/* Número de times */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Número de Times: {maxTeams}
          </label>
          <input
            type="range"
            min={GAME_CONSTANTS.MIN_TEAMS}
            max={GAME_CONSTANTS.MAX_TEAMS}
            value={maxTeams}
            onChange={(e) => setMaxTeams(parseInt(e.target.value))}
            className="w-full accent-yellow-500"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>{GAME_CONSTANTS.MIN_TEAMS}</span>
            <span>{GAME_CONSTANTS.MAX_TEAMS}</span>
          </div>

          {/* Preview dos times */}
          <div className="flex gap-2 mt-3 justify-center">
            {Array.from({ length: maxTeams }).map((_, i) => {
              const colorKeys = Object.keys(TEAM_COLORS) as TeamColor[];
              const color = TEAM_COLORS[colorKeys[i % colorKeys.length]];
              return (
                <div
                  key={i}
                  className="w-8 h-8 rounded-full border-2 border-white/20"
                  style={{ backgroundColor: color }}
                />
              );
            })}
          </div>
        </div>

        {/* Jogadores por time */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Jogadores por Time: {playersPerTeam}
          </label>
          <input
            type="range"
            min={GAME_CONSTANTS.MIN_PLAYERS_PER_TEAM}
            max={GAME_CONSTANTS.MAX_PLAYERS_PER_TEAM}
            value={playersPerTeam}
            onChange={(e) => setPlayersPerTeam(parseInt(e.target.value))}
            className="w-full accent-yellow-500"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>{GAME_CONSTANTS.MIN_PLAYERS_PER_TEAM}</span>
            <span>{GAME_CONSTANTS.MAX_PLAYERS_PER_TEAM}</span>
          </div>
        </div>

        {/* Resumo */}
        <div className="bg-gray-700 rounded-lg p-4">
          <h4 className="text-sm font-medium text-gray-300 mb-2">Resumo</h4>
          <ul className="text-sm text-white space-y-1">
            <li>• {maxTeams} times</li>
            <li>• {playersPerTeam} jogadores por time</li>
            <li>• {maxTeams * playersPerTeam} jogadores no total</li>
          </ul>
        </div>

        {/* Botão criar */}
        <motion.button
          type="submit"
          className={`
            w-full py-3 rounded-xl font-bold text-lg
            ${isLoading
              ? 'bg-gray-600 cursor-not-allowed'
              : 'bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-white'
            }
          `}
          whileHover={!isLoading ? { scale: 1.02 } : {}}
          whileTap={!isLoading ? { scale: 0.98 } : {}}
          disabled={isLoading || !roomName.trim()}
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
              Criando...
            </span>
          ) : (
            'Criar Sala'
          )}
        </motion.button>
      </form>
    </motion.div>
  );
}
