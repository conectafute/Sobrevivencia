// ============================================
// SOBREVIVENTES - Lógica Principal do Jogo
// ============================================

import {
  Card,
  CardType,
  GamePlayer,
  GameTeam,
  GameState,
  GamePhase,
  GameAction,
  ActionResult,
  GAME_CONSTANTS,
} from './types';
import { CARD_DEFINITIONS, ALL_CARD_TYPES } from './cards';
import { getCardsToDraw } from './dice';

// ============================================
// GERAÇÃO DE BARALHO
// ============================================

/**
 * Gera um UUID simples para instâncias de cartas
 */
function generateInstanceId(): string {
  return `card_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Cria um baralho completo com todas as cartas
 */
export function createDeck(): Card[] {
  const deck: Card[] = [];

  ALL_CARD_TYPES.forEach(type => {
    const definition = CARD_DEFINITIONS[type];
    for (let i = 0; i < definition.quantity; i++) {
      deck.push({
        instance_id: generateInstanceId(),
        type,
        definition,
      });
    }
  });

  return shuffleDeck(deck);
}

/**
 * Embaralha o baralho (Fisher-Yates shuffle)
 */
export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// ============================================
// DISTRIBUIÇÃO INICIAL
// ============================================

/**
 * Distribui cartas iniciais para todos os jogadores
 */
export function dealInitialCards(
  deck: Card[],
  players: GamePlayer[]
): { updatedDeck: Card[]; updatedPlayers: GamePlayer[] } {
  let currentDeck = [...deck];
  const updatedPlayers = players.map(player => {
    const hand: Card[] = [];

    for (let i = 0; i < GAME_CONSTANTS.INITIAL_CARDS; i++) {
      if (currentDeck.length > 0) {
        hand.push(currentDeck.pop()!);
      }
    }

    return { ...player, hand };
  });

  return { updatedDeck: currentDeck, updatedPlayers };
}

// ============================================
// SISTEMA DE COMPRAS
// ============================================

/**
 * Compra cartas para um jogador
 */
export function drawCards(
  player: GamePlayer,
  deck: Card[],
  count: number
): { updatedPlayer: GamePlayer; updatedDeck: Card[] } {
  const drawnCards: Card[] = [];
  let currentDeck = [...deck];

  for (let i = 0; i < count; i++) {
    if (currentDeck.length > 0) {
      drawnCards.push(currentDeck.pop()!);
    }
  }

  // Verificar limite de mão
  const maxHandSize = GAME_CONSTANTS.MAX_HAND_SIZE;
  const totalCards = [...player.hand, ...drawnCards];
  const excessCards = totalCards.length - maxHandSize;

  let finalHand = totalCards;
  if (excessCards > 0) {
    // Descartar cartas extras aleatoriamente
    for (let i = 0; i < excessCards; i++) {
      const randomIndex = Math.floor(Math.random() * finalHand.length);
      finalHand.splice(randomIndex, 1);
    }
  }

  return {
    updatedPlayer: { ...player, hand: finalHand },
    updatedDeck: currentDeck,
  };
}

/**
 * Processa a compra de cartas baseada no valor do dado
 */
export function processDiceRoll(
  player: GamePlayer,
  deck: Card[],
  diceValue: number
): {
  updatedPlayer: GamePlayer;
  updatedDeck: Card[];
  cardsDrawn: number;
} {
  const cardsToDraw = getCardsToDraw(diceValue);

  if (cardsToDraw === 0) {
    return { updatedPlayer: player, updatedDeck: deck, cardsDrawn: 0 };
  }

  const { updatedPlayer, updatedDeck } = drawCards(player, deck, cardsToDraw);

  return {
    updatedPlayer,
    updatedDeck,
    cardsDrawn: cardsToDraw,
  };
}

// ============================================
// SISTEMA DE ATAQUE E DEFESA
// ============================================

/**
 * Verifica se um jogador pode atacar outro
 */
export function canAttack(
  attacker: GamePlayer,
  target: GamePlayer,
  teams: GameTeam[]
): boolean {
  // Não pode atacar a si mesmo
  if (attacker.id === target.id) return false;

  // Não pode atacar jogadores mortos
  if (!target.is_alive) return false;

  // Não pode atacar membros do mesmo time
  if (attacker.team_id === target.team_id) return false;

  // Verificar se o time do alvo está vivo
  const targetTeam = teams.find(t => t.id === target.team_id);
  if (!targetTeam || !targetTeam.is_alive) return false;

  return true;
}

/**
 * Verifica se um jogador pode ser salvado
 */
export function canHeal(
  healer: GamePlayer,
  target: GamePlayer,
  teams: GameTeam[]
): boolean {
  // Não pode curar a si mesmo (exceto Médico)
  // if (healer.id === target.id) return false;

  // Não pode curar jogadores vivos (só mortos)
  if (target.is_alive) return false;

  // Só pode curar membros do mesmo time
  if (healer.team_id !== target.team_id) return false;

  return true;
}

/**
 * Executa um ataque
 */
export function executeAttack(
  attacker: GamePlayer,
  target: GamePlayer,
  cardType: CardType
): ActionResult {
  const events: ActionResult['events'] = [];
  const stateChanges: Partial<GameState> = {};

  // Criar evento de ataque
  events.push({
    id: `event_${Date.now()}`,
    room_id: '',
    player_id: attacker.id,
    event_type: 'attack',
    event_data: {
      attacker_id: attacker.id,
      target_id: target.id,
      card_type: cardType,
    },
    round_number: 0,
    created_at: new Date().toISOString(),
  });

  return {
    success: true,
    message: `${attacker.username} atacou ${target.username}!`,
    events,
    state_changes: stateChanges,
  };
}

/**
 * Executa uma defesa
 */
export function executeDefense(
  defender: GamePlayer,
  attacker: GamePlayer,
  cardType: CardType
): ActionResult {
  const events: ActionResult['events'] = [];

  // Criar evento de defesa
  events.push({
    id: `event_${Date.now()}`,
    room_id: '',
    player_id: defender.id,
    event_type: 'defense',
    event_data: {
      defender_id: defender.id,
      attacker_id: attacker.id,
      card_type: cardType,
    },
    round_number: 0,
    created_at: new Date().toISOString(),
  });

  return {
    success: true,
    message: `${defender.username} defendeu o ataque de ${attacker.username}!`,
    events,
    state_changes: {},
  };
}

// ============================================
// SISTEMA DE MORTES ELIMINAÇÕES
// ============================================

/**
 * Marca um jogador como morto
 */
export function killPlayer(
  player: GamePlayer,
  teams: GameTeam[]
): { updatedPlayer: GamePlayer; updatedTeams: GameTeam[] } {
  const updatedTeams = teams.map(team => {
    if (team.id === player.team_id) {
      const alivePlayers = team.players.filter(
        p => p.id !== player.id && p.is_alive
      );
      return {
        ...team,
        is_alive: alivePlayers.length > 0,
        players: team.players.map(p =>
          p.id === player.id ? { ...p, is_alive: false } : p
        ),
      };
    }
    return team;
  });

  return {
    updatedPlayer: { ...player, is_alive: false },
    updatedTeams,
  };
}

/**
 * Verifica se um time foi eliminado
 */
export function isTeamEliminated(team: GameTeam): boolean {
  return !team.players.some(p => p.is_alive);
}

/**
 * Verifica se o jogo acabou
 */
export function isGameOver(teams: GameTeam[]): GameTeam | null {
  const aliveTeams = teams.filter(t => t.is_alive);

  if (aliveTeams.length === 1) {
    return aliveTeams[0];
  }

  return null;
}

// ============================================
// SISTEMA DE TURNOS
// ============================================

/**
 * Gera a ordem de turnos
 */
export function generateTurnOrder(teams: GameTeam[]): string[] {
  const turnOrder: string[] = [];

  teams.forEach(team => {
    team.players
      .filter(p => p.is_alive)
      .forEach(player => {
        turnOrder.push(player.id);
      });
  });

  // Embaralhar a ordem
  for (let i = turnOrder.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [turnOrder[i], turnOrder[j]] = [turnOrder[j], turnOrder[i]];
  }

  return turnOrder;
}

/**
 * Obtém o próximo jogador na ordem de turnos
 */
export function getNextPlayer(
  currentPlayerId: string,
  turnOrder: string[],
  players: GamePlayer[]
): string | null {
  const currentIndex = turnOrder.indexOf(currentPlayerId);
  let nextIndex = (currentIndex + 1) % turnOrder.length;

  // Pular jogadores mortos
  let attempts = 0;
  while (attempts < turnOrder.length) {
    const nextPlayerId = turnOrder[nextIndex];
    const nextPlayer = players.find(p => p.id === nextPlayerId);

    if (nextPlayer && nextPlayer.is_alive) {
      return nextPlayerId;
    }

    nextIndex = (nextIndex + 1) % turnOrder.length;
    attempts++;
  }

  return null;
}

// ============================================
// PROCESSAMENTO DE AÇÕES
// ============================================

/**
 * Processa uma ação do jogo
 */
export function processAction(
  action: GameAction,
  gameState: GameState,
  players: GamePlayer[],
  teams: GameTeam[]
): ActionResult {
  const player = players.find(p => p.id === action.player_id);

  if (!player) {
    return {
      success: false,
      message: 'Jogador não encontrado',
      events: [],
      state_changes: {},
    };
  }

  switch (action.type) {
    case 'roll_dice':
      return handleRollDice(player, gameState);

    case 'draw_card':
      return handleDrawCard(player, gameState, action.card_id);

    case 'play_card':
      return handlePlayCard(player, action, gameState, players, teams);

    case 'defend':
      return handleDefend(player, action, gameState, players);

    case 'pass_turn':
      return handlePassTurn(player, gameState, players);

    default:
      return {
        success: false,
        message: 'Ação não reconhecida',
        events: [],
        state_changes: {},
      };
  }
}

/**
 * Handler: Rolar dados
 */
function handleRollDice(
  player: GamePlayer,
  gameState: GameState
): ActionResult {
  if (gameState.current_phase !== 'draw') {
    return {
      success: false,
      message: 'Não é hora de rolar os dados',
      events: [],
      state_changes: {},
    };
  }

  return {
    success: true,
    message: `${player.username} rolanou os dados!`,
    events: [],
    state_changes: { current_phase: 'play' },
  };
}

/**
 * Handler: Comprar carta
 */
function handleDrawCard(
  player: GamePlayer,
  gameState: GameState,
  cardInstanceId?: string
): ActionResult {
  return {
    success: true,
    message: `${player.username} comprou uma carta!`,
    events: [],
    state_changes: {},
  };
}

/**
 * Handler: Jogar carta
 */
function handlePlayCard(
  player: GamePlayer,
  action: GameAction,
  gameState: GameState,
  players: GamePlayer[],
  teams: GameTeam[]
): ActionResult {
  if (!action.card_id) {
    return {
      success: false,
      message: 'Nenhuma carta selecionada',
      events: [],
      state_changes: {},
    };
  }

  const card = player.hand.find(c => c.instance_id === action.card_id);

  if (!card) {
    return {
      success: false,
      message: 'Carta não encontrada na sua mão',
      events: [],
      state_changes: {},
    };
  }

  return {
    success: true,
    message: `${player.username} jogou ${card.definition.name}!`,
    events: [],
    state_changes: {},
  };
}

/**
 * Handler: Defender
 */
function handleDefend(
  player: GamePlayer,
  action: GameAction,
  gameState: GameState,
  players: GamePlayer[]
): ActionResult {
  return {
    success: true,
    message: `${player.username} se defendeu!`,
    events: [],
    state_changes: {},
  };
}

/**
 * Handler: Passar a vez
 */
function handlePassTurn(
  player: GamePlayer,
  gameState: GameState,
  players: GamePlayer[]
): ActionResult {
  const nextPlayerId = getNextPlayer(
    player.id,
    gameState.turn_order,
    players
  );

  return {
    success: true,
    message: `${player.username} passou a vez!`,
    events: [],
    state_changes: {
      current_player_id: nextPlayerId,
      current_phase: 'draw',
    },
  };
}

// ============================================
// INICIALIZAÇÃO DO ESTADO DO JOGO
// ============================================

/**
 * Cria o estado inicial do jogo
 */
export function createInitialState(roomId: string): GameState {
  return {
    id: `state_${Date.now()}`,
    room_id: roomId,
    current_team_id: null,
    current_player_id: null,
    current_round: 1,
    current_phase: 'setup',
    deck: createDeck(),
    discard: [],
    field_cards: [],
    turn_order: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

/**
 * Inicia o jogo com jogadores e times
 */
export function startGame(
  state: GameState,
  teams: GameTeam[]
): { updatedState: GameState; updatedTeams: GameTeam[] } {
  // Gerar ordem de turnos
  const turnOrder = generateTurnOrder(teams);

  // Distribuir cartas iniciais
  const allPlayers = teams.flatMap(t => t.players);
  const { updatedDeck, updatedPlayers } = dealInitialCards(state.deck, allPlayers);

  // Atualizar times com jogadores atualizados
  const updatedTeams = teams.map(team => ({
    ...team,
    players: updatedPlayers.filter(p => p.team_id === team.id),
  }));

  return {
    updatedState: {
      ...state,
      deck: updatedDeck,
      turn_order: turnOrder,
      current_player_id: turnOrder[0],
      current_phase: 'draw',
      current_round: 1,
    },
    updatedTeams,
  };
}
