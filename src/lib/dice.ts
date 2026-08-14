// ============================================
// SOBREVIVENTES - Sistema de Dados
// ============================================

import { DiceRoll, GAME_CONSTANTS } from './types';

// ============================================
// CONSTANTES DO DADO
// ============================================

const DICE_SIDES = GAME_CONSTANTS.DICE_SIDES;
const DRAW_THRESHOLDS = GAME_CONSTANTS.DRAW_THRESHOLDS;

// ============================================
// FUNÇÕES PRINCIPAIS
// ============================================

/**
 * Rola um dado D20 e retorna o valor
 */
export function rollDice(): number {
  return Math.floor(Math.random() * DICE_SIDES) + 1;
}

/**
 * Rola o dado e retorna o número de cartas a comprar
 */
export function rollForCards(): { value: number; cardsToDraw: number } {
  const value = rollDice();
  const cardsToDraw = getCardsToDraw(value);

  return { value, cardsToDraw };
}

/**
 * Calcula quantas cartas devem ser compradas baseado no valor do dado
 */
export function getCardsToDraw(diceValue: number): number {
  const twoCardsValues: readonly number[] = DRAW_THRESHOLDS.TWO_CARDS;
  const oneCardValues: readonly number[] = DRAW_THRESHOLDS.ONE_CARD;

  if (twoCardsValues.includes(diceValue)) {
    return 2;
  }
  if (oneCardValues.includes(diceValue)) {
    return 1;
  }
  return 0;
}

/**
 * Cria um registro de rolagem de dados
 */
export function createDiceRoll(
  playerId: string,
  value: number,
  cardsDrawn: number
): DiceRoll {
  return {
    player_id: playerId,
    value,
    timestamp: Date.now(),
    cards_drawn: cardsDrawn,
  };
}

/**
 * Verifica se o valor do dado resulta em compra de cartas
 */
export function doesDiceDrawCards(diceValue: number): boolean {
  return getCardsToDraw(diceValue) > 0;
}

/**
 * Obtém a descrição do resultado do dado
 */
export function getDiceResultDescription(diceValue: number): string {
  const cardsToDraw = getCardsToDraw(diceValue);

  if (cardsToDraw === 0) {
    return `Resultado ${diceValue}: Nenhuma carta comprada`;
  }

  if (cardsToDraw === 1) {
    return `Resultado ${diceValue}: Compre 1 carta`;
  }

  return `Resultado ${diceValue}: Compre 2 cartas`;
}

/**
 * Obtém a cor do dado baseado no resultado
 */
export function getDiceColor(diceValue: number): string {
  if (diceValue >= 15) return '#22C55E'; // Verde - ótimo
  if (diceValue >= 10) return '#3B82F6'; // Azul - bom
  if (diceValue >= 5) return '#EAB308';  // Amarelo - médio
  return '#EF4444';                       // Ruim
}

/**
 * Obtém a classificação do resultado do dado
 */
export function getDiceRating(diceValue: number): 'critical' | 'good' | 'average' | 'bad' {
  if (diceValue >= 15) return 'critical';
  if (diceValue >= 10) return 'good';
  if (diceValue >= 5) return 'average';
  return 'bad';
}

/**
 * Animação de rolagem de dados (retorna valores intermediários)
 */
export function simulateDiceRollAnimation(duration: number = 1000): number[] {
  const steps = 10;
  const interval = duration / steps;
  const finalValue = rollDice();

  const intermediateValues: number[] = [];
  for (let i = 0; i < steps; i++) {
    intermediateValues.push(Math.floor(Math.random() * DICE_SIDES) + 1);
  }

  // O último valor sempre será o resultado final
  intermediateValues.push(finalValue);

  return intermediateValues;
}

/**
 * Calcula probabilidade de compra de cartas
 */
export function getDrawProbability(): { oneCard: number; twoCards: number; none: number } {
  const total = DICE_SIDES;
  const oneCardCount = DRAW_THRESHOLDS.ONE_CARD.length;
  const twoCardsCount = DRAW_THRESHOLDS.TWO_CARDS.length;
  const noneCount = total - oneCardCount - twoCardsCount;

  return {
    oneCard: (oneCardCount / total) * 100,
    twoCards: (twoCardsCount / total) * 100,
    none: (noneCount / total) * 100,
  };
}

/**
 * Gera estatísticas de múltiplas rolagens
 */
export function getDiceStatistics(rolls: number[]): {
  average: number;
  min: number;
  max: number;
  distribution: Record<number, number>;
} {
  const distribution: Record<number, number> = {};

  for (let i = 1; i <= DICE_SIDES; i++) {
    distribution[i] = 0;
  }

  rolls.forEach(value => {
    distribution[value] = (distribution[value] || 0) + 1;
  });

  return {
    average: rolls.reduce((a, b) => a + b, 0) / rolls.length,
    min: Math.min(...rolls),
    max: Math.max(...rolls),
    distribution,
  };
}
