// ============================================
// SOBREVIVENTES - Motor de IA dos Bots (Com Aprendizado)
// ============================================

import {
  GamePlayer,
  GameTeam,
  GameState,
  Card,
  CardType,
  BotDifficulty,
  GameAction,
  BotMemory,
  TurnRecord,
  createBotMemory,
} from './types';
import { CARD_DEFINITIONS } from './cards';

// ============================================
// CONSTANTES DE APRENDIZADO
// ============================================

const AWARENESS_GAIN = {
  PLAY_CARD: 5,
  BEING_ATTACKED: 10,
  ALLY_DIED: 15,
  ROUND_COMPLETE: 3,
  CARD_DEFENDED: 8,
  CARD_SUCCESS: 4,
};

const AWARENESS_THRESHOLDS = {
  RANDOM: 30,
  LEARNING: 60,
  STRATEGIC: 80,
};

// ============================================
// NOMES DOS BOTS
// ============================================

let botCounter = 0;

export function generateBotName(): string {
  const names = [
    'Guerreiro', 'Mago', 'Arqueiro', 'Curandeiro',
    'Paladino', 'Assassino', 'Bardo', 'Druida',
    'Necromante', 'Alquimista', 'Cavaleiro', 'Gatuno',
    'Berserker', 'Sentinela', 'Invocador', 'Sombra',
  ];
  botCounter++;
  return `${names[botCounter % names.length]} Bot`;
}

export function resetBotCounter(): void {
  botCounter = 0;
}

// ============================================
// PRIORIDADE BASE DE CARTAS
// ============================================

const BASE_CARD_PRIORITY: Record<CardType, number> = {
  bruxa: 9,
  necromante: 8,
  espelho: 7,
  arqueiro: 6,
  medico: 6,
  vingador: 5,
  lobisomem: 5,
  poco: 4,
  velha_rabugenta: 4,
  vidente: 3,
  menino_travesso: 3,
  carruagem: 2,
};

const ATTACK_CARDS: CardType[] = ['arqueiro', 'lobisomem', 'bruxa'];
const DEFENSE_CARDS: CardType[] = ['espelho'];
const UTILITY_CARDS: CardType[] = [
  'medico', 'necromante', 'vidente', 'menino_travesso', 'poco',
  'velha_rabugenta', 'vingador', 'carruagem',
];

// ============================================
// FUNÇÕES DE MEMÓRIA E APRENDIZADO
// ============================================

/**
 * Obtém ou cria memória para um bot
 */
export function getBotMemory(bot: GamePlayer): BotMemory {
  if (!bot.bot_memory) {
    return createBotMemory();
  }
  return bot.bot_memory;
}

/**
 * Atualiza a consciência (awareness) do bot
 */
export function increaseAwareness(bot: GamePlayer, amount: number): BotMemory {
  const memory = getBotMemory(bot);
  return {
    ...memory,
    awareness: Math.min(100, memory.awareness + amount),
  };
}

/**
 * Registra uma ação do bot
 */
export function recordAction(
  memory: BotMemory,
  record: TurnRecord
): BotMemory {
  const newMemory = { ...memory };
  newMemory.turn_history = [...memory.turn_history, record];

  // Atualizar estatísticas da carta
  if (record.card_type) {
    const cardStats = { ...newMemory.card_stats[record.card_type] };
    cardStats.times_played++;

    if (record.outcome === 'success') {
      cardStats.times_successful++;
    } else if (record.outcome === 'defended') {
      cardStats.times_defended++;
    }

    newMemory.card_stats = {
      ...newMemory.card_stats,
      [record.card_type]: cardStats,
    };
  }

  // Atualizar estatísticas do alvo
  if (record.target_id) {
    const targetStats = { ...newMemory.target_stats[record.target_id] };
    targetStats.times_targeted++;

    if (record.outcome === 'success') {
      targetStats.times_killed++;
    } else if (record.outcome === 'defended') {
      targetStats.times_defended++;
    }

    newMemory.target_stats = {
      ...newMemory.target_stats,
      [record.target_id]: targetStats,
    };
  }

  return newMemory;
}

/**
 * Calcula prioridade de uma carta baseado na memória
 */
function getAdaptiveCardPriority(
  cardType: CardType,
  memory: BotMemory
): number {
  const base = BASE_CARD_PRIORITY[cardType];
  const stats = memory.card_stats[cardType];

  // Se não tem dados suficientes, usar prioridade base
  if (stats.times_played < 3) {
    return base;
  }

  // Calcular taxas
  const successRate = stats.times_successful / stats.times_played;
  const defenseRate = stats.times_defended / stats.times_played;

  // Ajustar prioridade baseado no sucesso
  // Cartas que funcionam = mais prioridade
  // Cartas que são defendidas = menos prioridade
  const adjustedPriority = base * (0.5 + successRate * 0.8) * (1.0 - defenseRate * 0.4);

  return Math.max(1, Math.min(10, adjustedPriority));
}

/**
 * Escolhe melhor alvo baseado na memória
 */
function getAdaptiveTarget(
  bot: GamePlayer,
  teams: GameTeam[],
  memory: BotMemory
): GamePlayer | null {
  const enemies = getEnemyPlayers(bot, teams);
  if (enemies.length === 0) return null;

  // Se tem pouco awareness, escolher aleatório
  if (memory.awareness < AWARENESS_THRESHOLDS.RANDOM) {
    return enemies[Math.floor(Math.random() * enemies.length)];
  }

  // Calcular pontuação para cada alvo
  const scoredEnemies = enemies.map(enemy => {
    let score = 50; // Base

    // Bonus: alvos com menos cartas (mais fáceis)
    score += (7 - Math.min(enemy.hand.length, 7)) * 3;

    // Bonus/Penalty baseado em estatísticas passadas
    const targetStats = memory.target_stats[enemy.id];
    if (targetStats && targetStats.times_targeted > 0) {
      const killRate = targetStats.times_killed / targetStats.times_targeted;
      const defendRate = targetStats.times_defended / targetStats.times_targeted;

      // Se já matou esse alvo antes = bom alvo
      score += killRate * 20;

      // Se esse alvo defende muito = evitar
      score -= defendRate * 15;
    }

    // Penalty: alvos que estão em time maior (difícil de eliminar)
    const enemyTeam = teams.find(t => t.id === enemy.team_id);
    if (enemyTeam) {
      const aliveInTeam = enemyTeam.players.filter(p => p.is_alive).length;
      score -= aliveInTeam * 2;
    }

    return { enemy, score };
  });

  // Ordenar por pontuação e escolher entre os top 3
  scoredEnemies.sort((a, b) => b.score - a.score);
  const topN = Math.min(3, scoredEnemies.length);
  const selectedIndex = Math.floor(Math.random() * topN);

  return scoredEnemies[selectedIndex].enemy;
}

// ============================================
// FUNÇÕES UTILITÁRIAS
// ============================================

function getEnemyPlayers(bot: GamePlayer, teams: GameTeam[]): GamePlayer[] {
  return teams
    .filter(t => t.id !== bot.team_id && t.is_alive)
    .flatMap(t => t.players)
    .filter(p => p.is_alive);
}

function getAllies(bot: GamePlayer, teams: GameTeam[]): GamePlayer[] {
  return teams
    .filter(t => t.id === bot.team_id)
    .flatMap(t => t.players)
    .filter(p => p.is_alive && p.id !== bot.id);
}

function getDeadAllies(bot: GamePlayer, teams: GameTeam[]): GamePlayer[] {
  return teams
    .filter(t => t.id === bot.team_id)
    .flatMap(t => t.players)
    .filter(p => !p.is_alive);
}

function hasAttackCards(hand: Card[]): boolean {
  return hand.some(c => ATTACK_CARDS.includes(c.type));
}

function hasDefenseCards(hand: Card[]): boolean {
  return hand.some(c => DEFENSE_CARDS.includes(c.type));
}

function hasUtilityCards(hand: Card[]): boolean {
  return hand.some(c => UTILITY_CARDS.includes(c.type));
}

function getBestCard(hand: Card[], types: CardType[]): Card | null {
  const candidates = hand.filter(c => types.includes(c.type));
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => (BASE_CARD_PRIORITY[b.type] || 0) - (BASE_CARD_PRIORITY[a.type] || 0));
  return candidates[0];
}

function getBestCardAdaptive(hand: Card[], types: CardType[], memory: BotMemory): Card | null {
  const candidates = hand.filter(c => types.includes(c.type));
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => getAdaptiveCardPriority(b.type, memory) - getAdaptiveCardPriority(a.type, memory));
  return candidates[0];
}

function getRandomCard(hand: Card[]): Card | null {
  if (hand.length === 0) return null;
  return hand[Math.floor(Math.random() * hand.length)];
}

function getRandomEnemy(bot: GamePlayer, teams: GameTeam[]): GamePlayer | null {
  const enemies = getEnemyPlayers(bot, teams);
  if (enemies.length === 0) return null;
  return enemies[Math.floor(Math.random() * enemies.length)];
}

// ============================================
// DECISÕES POR DIFICULDADE
// ============================================

/**
 * Decisão para bot FÁCIL (sempre aleatório, sem aprendizado)
 */
function decideEasy(
  bot: GamePlayer,
  gameState: GameState,
  teams: GameTeam[]
): GameAction | null {
  const { hand } = bot;

  if (hand.length === 0) {
    return { type: 'pass_turn', player_id: bot.id };
  }

  // 40% de chance de jogar carta
  if (Math.random() < 0.4) {
    const card = getRandomCard(hand);
    if (card) {
      const target = getRandomEnemy(bot, teams);
      return {
        type: 'play_card',
        player_id: bot.id,
        card_id: card.instance_id,
        target_player_id: target?.id,
      };
    }
  }

  return { type: 'pass_turn', player_id: bot.id };
}

/**
 * Decisão para bot MÉDIO (parcialmente informado)
 */
function decideMedium(
  bot: GamePlayer,
  gameState: GameState,
  teams: GameTeam[]
): GameAction | null {
  const { hand } = bot;
  const enemies = getEnemyPlayers(bot, teams);

  if (hand.length === 0) {
    return { type: 'pass_turn', player_id: bot.id };
  }

  // 1. Tentar atacar se tiver carta de ataque
  if (hasAttackCards(hand) && enemies.length > 0) {
    const card = getBestCard(hand, ATTACK_CARDS);
    if (card) {
      const target = getRandomEnemy(bot, teams);
      return {
        type: 'play_card',
        player_id: bot.id,
        card_id: card.instance_id,
        target_player_id: target?.id,
      };
    }
  }

  // 2. Usar utilidade se tiver
  if (hasUtilityCards(hand)) {
    const card = getBestCard(hand, UTILITY_CARDS);
    if (card) {
      if (card.type === 'medico' || card.type === 'necromante') {
        const deadAllies = getDeadAllies(bot, teams);
        if (deadAllies.length > 0) {
          return {
            type: 'play_card',
            player_id: bot.id,
            card_id: card.instance_id,
            target_player_id: deadAllies[0].id,
          };
        }
      }
      const target = enemies.length > 0 ? enemies[0] : undefined;
      return {
        type: 'play_card',
        player_id: bot.id,
        card_id: card.instance_id,
        target_player_id: target?.id,
      };
    }
  }

  // 3. 50% de chance de passar
  if (Math.random() < 0.5) {
    return { type: 'pass_turn', player_id: bot.id };
  }

  return null;
}

/**
 * Decisão para bot DIFÍCIL (com aprendizado progressivo)
 */
function decideHard(
  bot: GamePlayer,
  gameState: GameState,
  teams: GameTeam[]
): GameAction | null {
  const { hand } = bot;
  const memory = getBotMemory(bot);
  const awareness = memory.awareness;

  if (hand.length === 0) {
    return { type: 'pass_turn', player_id: bot.id };
  }

  // BAIXA AWARENESS (0-30%): Comportamento aleatório (como easy)
  if (awareness < AWARENESS_THRESHOLDS.RANDOM) {
    return decideEasy(bot, gameState, teams);
  }

  // MÉDIA AWARENESS (30-60%): Decisões parcialmente informadas
  if (awareness < AWARENESS_THRESHOLDS.LEARNING) {
    const enemies = getEnemyPlayers(bot, teams);
    const allies = getAllies(bot, teams);
    const deadAllies = getDeadAllies(bot, teams);

    // Usar estatísticas básicas para escolher carta
    if (hasAttackCards(hand) && enemies.length > 0) {
      const card = getBestCardAdaptive(hand, ATTACK_CARDS, memory);
      if (card) {
        const target = getAdaptiveTarget(bot, teams, memory);
        return {
          type: 'play_card',
          player_id: bot.id,
          card_id: card.instance_id,
          target_player_id: target?.id,
        };
      }
    }

    if (hasUtilityCards(hand)) {
      const card = getBestCardAdaptive(hand, UTILITY_CARDS, memory);
      if (card) {
        if ((card.type === 'medico' || card.type === 'necromante') && deadAllies.length > 0) {
          return {
            type: 'play_card',
            player_id: bot.id,
            card_id: card.instance_id,
            target_player_id: deadAllies[0].id,
          };
        }
        const target = enemies.length > 0 ? enemies[0] : undefined;
        return {
          type: 'play_card',
          player_id: bot.id,
          card_id: card.instance_id,
          target_player_id: target?.id,
        };
      }
    }

    return { type: 'pass_turn', player_id: bot.id };
  }

  // ALTA AWARENESS (60-80%): Decisões estratégicas
  if (awareness < AWARENESS_THRESHOLDS.STRATEGIC) {
    const enemies = getEnemyPlayers(bot, teams);
    const allies = getAllies(bot, teams);
    const deadAllies = getDeadAllies(bot, teams);
    const isLosing = allies.length < enemies.length;

    // Prioridade: curar > atacar > utilidade

    // 1. Curar aliado morto se tiver médico
    if (deadAllies.length > 0) {
      const medicCard = hand.find(c => c.type === 'medico' || c.type === 'necromante');
      if (medicCard) {
        return {
          type: 'play_card',
          player_id: bot.id,
          card_id: medicCard.instance_id,
          target_player_id: deadAllies[0].id,
        };
      }
    }

    // 2. Atacar se tiver carta e inimigos
    if (hasAttackCards(hand) && enemies.length > 0) {
      const card = getBestCardAdaptive(hand, ATTACK_CARDS, memory);
      if (card) {
        const target = getAdaptiveTarget(bot, teams, memory);
        return {
          type: 'play_card',
          player_id: bot.id,
          card_id: card.instance_id,
          target_player_id: target?.id,
        };
      }
    }

    // 3. Usar utilidade estrategicamente
    if (hasUtilityCards(hand)) {
      const card = getBestCardAdaptive(hand, UTILITY_CARDS, memory);
      if (card) {
        const target = enemies.length > 0 ? getAdaptiveTarget(bot, teams, memory) : undefined;
        return {
          type: 'play_card',
          player_id: bot.id,
          card_id: card.instance_id,
          target_player_id: target?.id,
        };
      }
    }

    return { type: 'pass_turn', player_id: bot.id };
  }

  // MUITO ALTA AWARENESS (80-100%): Decisões quase ótimas
  const enemies = getEnemyPlayers(bot, teams);
  const allies = getAllies(bot, teams);
  const deadAllies = getDeadAllies(bot, teams);
  const isLosing = allies.length < enemies.length;

  // 1. Se está perdendo e tem defesa, guardar
  // 2. Se tem médico e aliados mortos, priorizar cura
  if (deadAllies.length > 0) {
    const medicCard = hand.find(c => c.type === 'medico' || c.type === 'necromante');
    if (medicCard) {
      return {
        type: 'play_card',
        player_id: bot.id,
        card_id: medicCard.instance_id,
        target_player_id: deadAllies[0].id,
      };
    }
  }

  // 3. Atacar o alvo mais perigoso
  if (hasAttackCards(hand) && enemies.length > 0) {
    const card = getBestCardAdaptive(hand, ATTACK_CARDS, memory);
    if (card) {
      // Escolher alvo com mais cartas
      const sortedEnemies = [...enemies].sort((a, b) => b.hand.length - a.hand.length);
      const target = sortedEnemies[0];
      return {
        type: 'play_card',
        player_id: bot.id,
        card_id: card.instance_id,
        target_player_id: target.id,
      };
    }
  }

  // 4. Usar utilidade de área contra múltiplos inimigos
  if (hasUtilityCards(hand)) {
    const card = getBestCardAdaptive(hand, UTILITY_CARDS, memory);
    if (card) {
      if (card.type === 'poco' && enemies.length > 1) {
        return {
          type: 'play_card',
          player_id: bot.id,
          card_id: card.instance_id,
        };
      }

      if (card.type === 'velha_rabugenta' || card.type === 'vidente') {
        const target = getAdaptiveTarget(bot, teams, memory);
        return {
          type: 'play_card',
          player_id: bot.id,
          card_id: card.instance_id,
          target_player_id: target?.id,
        };
      }
    }
  }

  return { type: 'pass_turn', player_id: bot.id };
}

// ============================================
// FUNÇÕES PRINCIPAIS
// ============================================

/**
 * Gera a decisão do bot baseada na dificuldade
 */
export function getBotDecision(
  bot: GamePlayer,
  gameState: GameState,
  teams: GameTeam[]
): GameAction | null {
  if (!bot.is_bot || !bot.is_alive) {
    return null;
  }

  const difficulty = bot.bot_difficulty || 'medium';

  switch (difficulty) {
    case 'easy':
      return decideEasy(bot, gameState, teams);
    case 'medium':
      return decideMedium(bot, gameState, teams);
    case 'hard':
      return decideHard(bot, gameState, teams);
    default:
      return decideMedium(bot, gameState, teams);
  }
}

/**
 * Gera ações sequenciais do bot
 */
export function getBotTurnActions(
  bot: GamePlayer,
  gameState: GameState,
  teams: GameTeam[]
): GameAction[] {
  const actions: GameAction[] = [];

  actions.push({
    type: 'roll_dice',
    player_id: bot.id,
  });

  const decision = getBotDecision(bot, gameState, teams);
  if (decision) {
    actions.push(decision);
  } else {
    actions.push({
      type: 'pass_turn',
      player_id: bot.id,
    });
  }

  return actions;
}

/**
 * Cria um jogador bot com memória
 */
export function createBotPlayer(
  teamId: string,
  position: number,
  difficulty: BotDifficulty = 'medium'
): GamePlayer {
  const name = generateBotName();
  return {
    id: `bot_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    team_id: teamId,
    user_id: `bot_${Date.now()}`,
    username: name,
    display_name: name,
    avatar_url: null,
    hand: [],
    is_alive: true,
    is_ready: true,
    position,
    connected: true,
    is_bot: true,
    bot_difficulty: difficulty,
    bot_memory: createBotMemory(),
  };
}

/**
 * Atualiza a memória do bot após uma ação
 */
export function updateBotMemory(
  bot: GamePlayer,
  record: TurnRecord
): BotMemory {
  const memory = getBotMemory(bot);
  let newMemory = recordAction(memory, record);

  // Aumentar awareness baseado no tipo de evento
  let awarenessGain = AWARENESS_GAIN.PLAY_CARD;

  if (record.outcome === 'defended') {
    awarenessGain = AWARENESS_GAIN.CARD_DEFENDED;
  } else if (record.outcome === 'success') {
    awarenessGain = AWARENESS_GAIN.CARD_SUCCESS;
  }

  newMemory = {
    ...newMemory,
    awareness: Math.min(100, newMemory.awareness + awarenessGain),
  };

  return newMemory;
}

/**
 * Registra evento de ataque recebido
 */
export function recordBeingAttacked(bot: GamePlayer): BotMemory {
  const memory = getBotMemory(bot);
  return {
    ...memory,
    awareness: Math.min(100, memory.awareness + AWARENESS_GAIN.BEING_ATTACKED),
  };
}

/**
 * Registra morte de aliado
 */
export function recordAllyDeath(bot: GamePlayer): BotMemory {
  const memory = getBotMemory(bot);
  return {
    ...memory,
    awareness: Math.min(100, memory.awareness + AWARENESS_GAIN.ALLY_DIED),
  };
}

/**
 * Registra fim de rodada
 */
export function recordRoundComplete(bot: GamePlayer): BotMemory {
  const memory = getBotMemory(bot);
  return {
    ...memory,
    awareness: Math.min(100, memory.awareness + AWARENESS_GAIN.ROUND_COMPLETE),
  };
}
