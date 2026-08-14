// ============================================
// SOBREVIVENTES - Componente de Carta
// ============================================

'use client';

import { motion } from 'framer-motion';
import { Card as CardType } from '@/lib/types';
import { getRarityColor, getRarityName } from '@/lib/cards';

interface CardProps {
  card: CardType;
  onClick?: () => void;
  isSelected?: boolean;
  isPlayable?: boolean;
  size?: 'small' | 'medium' | 'large';
}

export function Card({
  card,
  onClick,
  isSelected = false,
  isPlayable = true,
  size = 'medium',
}: CardProps) {
  const { definition } = card;
  const rarityColor = getRarityColor(definition.rarity);

  const sizeClasses = {
    small: 'w-20 h-28 text-xs',
    medium: 'w-32 h-44 text-sm',
    large: 'w-40 h-56 text-base',
  };

  return (
    <motion.div
      className={`
        relative cursor-pointer rounded-xl border-2 shadow-lg
        transition-all duration-200
        ${sizeClasses[size]}
        ${isSelected ? 'border-yellow-400 ring-2 ring-yellow-400' : 'border-gray-700'}
        ${isPlayable ? 'hover:scale-105 hover:shadow-xl' : 'opacity-60 cursor-not-allowed'}
        bg-gradient-to-br from-gray-800 to-gray-900
      `}
      onClick={isPlayable ? onClick : undefined}
      whileHover={isPlayable ? { y: -8 } : {}}
      whileTap={isPlayable ? { scale: 0.95 } : {}}
      layout
    >
      {/* Header com emoji e nome */}
      <div className="p-2 text-center">
        <span className="text-2xl">{definition.emoji}</span>
      </div>

      {/* Nome da carta */}
      <div className="px-2 text-center">
        <h3 className="font-bold text-white truncate">{definition.name}</h3>
      </div>

      {/* Descrição */}
      <div className="px-2 py-1 flex-1 overflow-hidden">
        <p className="text-gray-300 text-xs line-clamp-3">
          {definition.description}
        </p>
      </div>

      {/* Footer com raridade */}
      <div
        className="absolute bottom-0 left-0 right-0 p-1 text-center rounded-b-xl"
        style={{ backgroundColor: rarityColor }}
      >
        <span className="text-white text-xs font-medium">
          {getRarityName(definition.rarity)}
        </span>
      </div>

      {/* Indicador de defesa */}
      {definition.can_defend && (
        <div className="absolute top-1 right-1 bg-blue-500 rounded-full p-1">
          <span className="text-white text-xs">🛡️</span>
        </div>
      )}

      {/* Indicador de seleção */}
      {isSelected && (
        <motion.div
          className="absolute inset-0 border-2 border-yellow-400 rounded-xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        />
      )}
    </motion.div>
  );
}
