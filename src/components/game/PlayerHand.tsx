// ============================================
// SOBREVIVENTES - Mão do Jogador
// ============================================

'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Card } from './Card';
import { Card as CardType } from '@/lib/types';

interface PlayerHandProps {
  cards: CardType[];
  selectedCardId: string | null;
  onCardSelect: (cardId: string) => void;
  isMyTurn: boolean;
}

export function PlayerHand({
  cards,
  selectedCardId,
  onCardSelect,
  isMyTurn,
}: PlayerHandProps) {
  return (
    <div className="w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 px-4">
        <h3 className="text-lg font-bold text-white">
          Suas Cartas ({cards.length})
        </h3>
        {!isMyTurn && (
          <span className="text-sm text-gray-400">
            Aguarde sua vez...
          </span>
        )}
      </div>

      {/* Hand */}
      <div className="flex flex-wrap justify-center gap-3 px-4 pb-4">
        <AnimatePresence mode="popLayout">
          {cards.map((card, index) => (
            <motion.div
              key={card.instance_id}
              initial={{ opacity: 0, y: 50, rotateZ: -10 }}
              animate={{
                opacity: 1,
                y: 0,
                rotateZ: 0,
              }}
              exit={{ opacity: 0, y: -50, scale: 0.5 }}
              transition={{
                duration: 0.3,
                delay: index * 0.05,
              }}
              style={{
                transformOrigin: 'bottom center',
              }}
            >
              <Card
                card={card}
                onClick={() => onCardSelect(card.instance_id)}
                isSelected={card.instance_id === selectedCardId}
                isPlayable={isMyTurn}
                size="medium"
              />
            </motion.div>
          ))}
        </AnimatePresence>

        {cards.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-8 text-gray-500"
          >
            <p className="text-4xl mb-2">🃏</p>
            <p>Sua mão está vazia</p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
