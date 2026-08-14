// ============================================
// SOBREVIVENTES - Componente de Dado D20
// ============================================

'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import { getDiceColor, getDiceRating } from '@/lib/dice';

interface DiceProps {
  isRolling: boolean;
  value: number | null;
  onRoll: () => void;
  disabled?: boolean;
}

export function Dice({ isRolling, value, onRoll, disabled = false }: DiceProps) {
  const [displayValue, setDisplayValue] = useState(value || 1);
  const [rollInterval, setRollInterval] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isRolling) {
      // Animação de rolagem
      const interval = setInterval(() => {
        setDisplayValue(Math.floor(Math.random() * 20) + 1);
      }, 50);

      setRollInterval(interval);

      return () => {
        if (interval) clearInterval(interval);
      };
    } else if (value) {
      // Parar na imagem final
      if (rollInterval) {
        clearInterval(rollInterval);
        setRollInterval(null);
      }
      setDisplayValue(value);
    }
  }, [isRolling, value]);

  const diceColor = value ? getDiceColor(value) : '#6B7280';
  const rating = value ? getDiceRating(value) : null;

  const ratingLabels = {
    critical: 'Ótimo!',
    good: 'Bom',
    average: 'Médio',
    bad: 'Ruim',
  };

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Dado */}
      <motion.div
        className={`
          relative w-32 h-32 rounded-2xl shadow-2xl
          flex items-center justify-center
          ${isRolling ? 'animate-pulse' : ''}
        `}
        style={{ backgroundColor: diceColor }}
        animate={isRolling ? { rotate: [0, 360] } : { rotate: 0 }}
        transition={{ duration: 0.5, repeat: isRolling ? Infinity : 0 }}
      >
        {/* Face do dado */}
        <div className="absolute inset-2 bg-white rounded-xl flex items-center justify-center">
          <motion.span
            className="text-5xl font-black text-gray-800"
            key={displayValue}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.1 }}
          >
            {displayValue}
          </motion.span>
        </div>

        {/* Cantos decorativos */}
        <div className="absolute top-2 left-2 w-3 h-3 bg-white/30 rounded-full" />
        <div className="absolute top-2 right-2 w-3 h-3 bg-white/30 rounded-full" />
        <div className="absolute bottom-2 left-2 w-3 h-3 bg-white/30 rounded-full" />
        <div className="absolute bottom-2 right-2 w-3 h-3 bg-white/30 rounded-full" />
      </motion.div>

      {/* Resultado */}
      <AnimatePresence>
        {value && !isRolling && rating && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-center"
          >
            <p className="text-2xl font-bold text-white">
              {value}
            </p>
            <p
              className="text-lg font-semibold"
              style={{ color: diceColor }}
            >
              {ratingLabels[rating]}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Botão de rolar */}
      <motion.button
        className={`
          px-8 py-3 rounded-xl font-bold text-lg
          transition-all duration-200
          ${disabled || isRolling
            ? 'bg-gray-600 cursor-not-allowed'
            : 'bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-white shadow-lg hover:shadow-xl'
          }
        `}
        onClick={onRoll}
        disabled={disabled || isRolling}
        whileHover={!disabled && !isRolling ? { scale: 1.05 } : {}}
        whileTap={!disabled && !isRolling ? { scale: 0.95 } : {}}
      >
        {isRolling ? 'Rolando...' : '🎲 Rolar Dado'}
      </motion.button>
    </div>
  );
}
