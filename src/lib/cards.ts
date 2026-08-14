// ============================================
// SOBREVIVENTES - Definição das Cartas
// ============================================

import { CardDefinition, CardType } from './types';

// ============================================
// CARTAS DO JOGO
// ============================================

export const CARD_DEFINITIONS: Record<CardType, CardDefinition> = {
  bruxa: {
    id: 'bruxa',
    name: 'Bruxa',
    description: 'Você tem uma poção para salvar alguém e uma para matar alguém.',
    flavor_text: 'As sombras sussurram seus segredos...',
    quantity: 5,
    rarity: 'rare',
    target: 'single',
    activation: 'turn_only',
    can_defend: true,
    emoji: '🧙‍♀️',
  },

  lobisomem: {
    id: 'lobisomem',
    name: 'Lobisomem',
    description: 'Escolha sua próxima vítima.',
    flavor_text: 'A lua cheia traz o perigo...',
    quantity: 8,
    rarity: 'common',
    target: 'adjacent',
    activation: 'turn_only',
    can_defend: false,
    emoji: '🐺',
  },

  velha_rabugenta: {
    id: 'velha_rabugenta',
    name: 'Velha Rabugenta',
    description: 'Escolha um jogador para ficar uma rodada sem jogar.',
    flavor_text: 'Saia do meu caminho!',
    quantity: 6,
    rarity: 'uncommon',
    target: 'single',
    activation: 'turn_only',
    can_defend: false,
    emoji: '👵',
  },

  vingador: {
    id: 'vingador',
    name: 'Vingador',
    description: 'Escolha um jogador para morrer caso você morra.',
    flavor_text: 'Se eu cair, você cai comigo!',
    quantity: 6,
    rarity: 'uncommon',
    target: 'single',
    activation: 'turn_only',
    can_defend: false,
    emoji: '⚔️',
  },

  vidente: {
    id: 'vidente',
    name: 'Vidente',
    description: 'Veja uma carta de outro jogador.',
    flavor_text: 'Os olhos revelam a verdade...',
    quantity: 5,
    rarity: 'uncommon',
    target: 'single',
    activation: 'turn_only',
    can_defend: false,
    emoji: '🔮',
  },

  poco: {
    id: 'poco',
    name: 'Poço',
    description: 'Escolha uma carta da mão de cada jogador e descarte-as.',
    flavor_text: 'Tudo cai no abismo...',
    quantity: 4,
    rarity: 'rare',
    target: 'all_players',
    activation: 'turn_only',
    can_defend: false,
    emoji: '🕳️',
  },

  medico: {
    id: 'medico',
    name: 'Médico',
    description: 'Escolha um jogador para salvar.',
    flavor_text: 'A cura está ao seu alcance!',
    quantity: 5,
    rarity: 'uncommon',
    target: 'single',
    activation: 'turn_only',
    can_defend: false,
    emoji: '⚕️',
  },

  espelho: {
    id: 'espelho',
    name: 'Espelho',
    description: 'Reverte um ataque sofrido.',
    flavor_text: 'Olho por olho, dente por dente!',
    quantity: 5,
    rarity: 'rare',
    target: 'self',
    activation: 'instant',
    can_defend: true,
    emoji: '🪞',
  },

  arqueiro: {
    id: 'arqueiro',
    name: 'Arqueiro',
    description: 'Ataque um jogador em qualquer posição.',
    flavor_text: 'A flecha nunca erra!',
    quantity: 5,
    rarity: 'uncommon',
    target: 'all_enemies',
    activation: 'turn_only',
    can_defend: false,
    emoji: '🏹',
  },

  menino_travesso: {
    id: 'menino_travesso',
    name: 'Menino Travesso',
    description: 'Troque uma carta de dois jogadores ou dê uma carta caso um jogador não tenha nenhuma.',
    flavor_text: 'Ei, deixa eu ver isso!',
    quantity: 8,
    rarity: 'common',
    target: 'single',
    activation: 'instant',
    can_defend: false,
    emoji: '😈',
  },

  necromante: {
    id: 'necromante',
    name: 'Necromante',
    description: 'Ressuscite um jogador e torne-o seu aliado.',
    flavor_text: 'A morte não é o fim...',
    quantity: 5,
    rarity: 'epic',
    target: 'dead_ally',
    activation: 'turn_only',
    can_defend: false,
    emoji: '💀',
  },

  carruagem: {
    id: 'carruagem',
    name: 'Carruagem',
    description: 'Role o dado e avance para a casa correspondente.',
    flavor_text: 'A jornada continua!',
    quantity: 4,
    rarity: 'common',
    target: 'none',
    activation: 'turn_only',
    can_defend: false,
    emoji: '🎠',
  },
};

// ============================================
// LISTA DE TODAS AS CARTAS
// ============================================

export const ALL_CARD_TYPES: CardType[] = Object.keys(CARD_DEFINITIONS) as CardType[];

// ============================================
// FUNÇÕES UTILITÁRIAS
// ============================================

/**
 * Obtém a definição de uma carta pelo seu tipo
 */
export function getCardDefinition(type: CardType): CardDefinition {
  return CARD_DEFINITIONS[type];
}

/**
 * Obtém todas as cartas de uma raridade específica
 */
export function getCardsByRarity(rarity: CardDefinition['rarity']): CardDefinition[] {
  return Object.values(CARD_DEFINITIONS).filter(card => card.rarity === rarity);
}

/**
 * Calcula o total de cartas no baralho
 */
export function getTotalDeckSize(): number {
  return Object.values(CARD_DEFINITIONS).reduce((total, card) => total + card.quantity, 0);
}

/**
 * Verifica se uma carta pode ser usada para defesa
 */
export function canCardDefend(type: CardType): boolean {
  return CARD_DEFINITIONS[type].can_defend;
}

/**
 * Obtém o emoji de uma carta
 */
export function getCardEmoji(type: CardType): string {
  return CARD_DEFINITIONS[type].emoji;
}

/**
 * Obtém a cor da raridade
 */
export function getRarityColor(rarity: CardDefinition['rarity']): string {
  const colors: Record<CardDefinition['rarity'], string> = {
    common: '#9CA3AF',      // Cinza
    uncommon: '#22C55E',    // Verde
    rare: '#3B82F6',        // Azul
    epic: '#A855F7',        // Roxo
  };
  return colors[rarity];
}

/**
 * Obtém o nome da raridade em português
 */
export function getRarityName(rarity: CardDefinition['rarity']): string {
  const names: Record<CardDefinition['rarity'], string> = {
    common: 'Comum',
    uncommon: 'Incomum',
    rare: 'Rara',
    epic: 'Épica',
  };
  return names[rarity];
}
