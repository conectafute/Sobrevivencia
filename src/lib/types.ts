// ============================================
// SOBREVIVENTES - Tipos TypeScript
// ============================================

// ============================================
// TIPOS DE USUÁRIO E PERFIL
// ============================================

export interface User {
  id: string;
  email?: string;
}

export interface Profile {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  games_played: number;
  games_won: number;
  total_score: number;
  created_at: string;
  updated_at: string;
}

// ============================================
// TIPOS DE CARTAS
// ============================================

export type CardType =
  | 'bruxa'
  | 'lobisomem'
  | 'velha_rabugenta'
  | 'vingador'
  | 'vidente'
  | 'poco'
  | 'medico'
  | 'espelho'
  | 'arqueiro'
  | 'menino_travesso'
  | 'necromante'
  | 'carruagem';

export type CardRarity = 'common' | 'uncommon' | 'rare' | 'epic';

export type CardTarget = 'self' | 'single' | 'adjacent' | 'all_enemies' | 'all_players' | 'dead_ally' | 'none';

export type CardActivation = 'instant' | 'turn_only' | 'reaction';

export interface CardDefinition {
  id: CardType;
  name: string;
  description: string;
  flavor_text: string;
  quantity: number;
  rarity: CardRarity;
  target: CardTarget;
  activation: CardActivation;
  can_defend: boolean;
  emoji: string;
}

export interface Card {
  instance_id: string;
  type: CardType;
  definition: CardDefinition;
}

// ============================================
// TIPOS DE DADOS
// ============================================

export interface DiceRoll {
  player_id: string;
  value: number;
  timestamp: number;
  cards_drawn: number;
}

// ============================================
// TIPOS DE JOGADOR E TIME
// ============================================

export type TeamColor =
  | 'red'
  | 'blue'
  | 'green'
  | 'yellow'
  | 'purple'
  | 'orange'
  | 'pink'
  | 'cyan';

export const TEAM_COLORS: Record<TeamColor, string> = {
  red: '#EF4444',
  blue: '#3B82F6',
  green: '#22C55E',
  yellow: '#EAB308',
  purple: '#A855F7',
  orange: '#F97316',
  pink: '#EC4899',
  cyan: '#06B6D4',
};

// ============================================
// TIPOS DE BOT
// ============================================

export type BotDifficulty = 'easy' | 'medium' | 'hard';

// ============================================
// TIPOS DE MEMÓRIA DO BOT
// ============================================

export interface CardStats {
  times_played: number;
  times_successful: number;
  times_defended: number;
}

export interface TargetStats {
  times_targeted: number;
  times_killed: number;
  times_defended: number;
}

export interface TurnRecord {
  round: number;
  hand_size: number;
  ally_count: number;
  enemy_count: number;
  action: 'play_card' | 'pass_turn';
  card_type?: CardType;
  target_id?: string;
  outcome: 'success' | 'defended' | 'failed' | 'unknown';
}

export interface BotMemory {
  awareness: number;
  turn_history: TurnRecord[];
  card_stats: Record<CardType, CardStats>;
  target_stats: Record<string, TargetStats>;
  cards_seen: CardType[];
  games_played: number;
  games_won: number;
}

export function createBotMemory(): BotMemory {
  return {
    awareness: 0,
    turn_history: [],
    card_stats: {
      bruxa: { times_played: 0, times_successful: 0, times_defended: 0 },
      lobisomem: { times_played: 0, times_successful: 0, times_defended: 0 },
      velha_rabugenta: { times_played: 0, times_successful: 0, times_defended: 0 },
      vingador: { times_played: 0, times_successful: 0, times_defended: 0 },
      vidente: { times_played: 0, times_successful: 0, times_defended: 0 },
      poco: { times_played: 0, times_successful: 0, times_defended: 0 },
      medico: { times_played: 0, times_successful: 0, times_defended: 0 },
      espelho: { times_played: 0, times_successful: 0, times_defended: 0 },
      arqueiro: { times_played: 0, times_successful: 0, times_defended: 0 },
      menino_travesso: { times_played: 0, times_successful: 0, times_defended: 0 },
      necromante: { times_played: 0, times_successful: 0, times_defended: 0 },
      carruagem: { times_played: 0, times_successful: 0, times_defended: 0 },
    },
    target_stats: {},
    cards_seen: [],
    games_played: 0,
    games_won: 0,
  };
}

export interface GamePlayer {
  id: string;
  team_id: string;
  user_id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  hand: Card[];
  is_alive: boolean;
  is_ready: boolean;
  position: number;
  connected: boolean;
  is_bot?: boolean;
  bot_difficulty?: BotDifficulty;
  bot_memory?: BotMemory;
}

export const BOT_NAMES: string[] = [
  'Guerreiro', 'Mago', 'Arqueiro', 'Curandeiro',
  'Paladino', 'Assassino', 'Bardo', 'Druida',
  'Necromante', 'Alquimista', 'Cavaleiro', 'Gatuno',
  'Berserker', 'Sentinela', 'Invocador', 'Sombra',
];

export const BOT_DIFFICULTY_LABELS: Record<BotDifficulty, string> = {
  easy: 'Fácil',
  medium: 'Médio',
  hard: 'Difícil',
};

export interface GameTeam {
  id: string;
  room_id: string;
  name: string;
  color: TeamColor;
  captain_id: string | null;
  score: number;
  is_alive: boolean;
  players: GamePlayer[];
}

// ============================================
// TIPOS DE SALA E ESTADO DO JOGO
// ============================================

export type RoomStatus = 'waiting' | 'playing' | 'paused' | 'finished';
export type GamePhase = 'setup' | 'draw' | 'play' | 'combat' | 'end';
export type GameEvent =
  | 'game_started'
  | 'turn_started'
  | 'turn_ended'
  | 'card_drawn'
  | 'card_played'
  | 'card_defended'
  | 'attack'
  | 'defense'
  | 'player_died'
  | 'team_eliminated'
  | 'game_over';

export interface GameRoom {
  id: string;
  name: string;
  host_id: string | null;
  room_code: string;
  max_teams: number;
  players_per_team: number;
  status: RoomStatus;
  winner_team_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface GameState {
  id: string;
  room_id: string;
  current_team_id: string | null;
  current_player_id: string | null;
  current_round: number;
  current_phase: GamePhase;
  deck: Card[];
  discard: Card[];
  field_cards: FieldCard[];
  turn_order: string[];
  created_at: string;
  updated_at: string;
}

export interface FieldCard {
  card: Card;
  owner_id: string;
  owner_team_id: string;
  activated_at: number;
  expires_at?: number;
}

// ============================================
// TIPOS DE EVENTOS
// ============================================

export interface GameEventRecord {
  id: string;
  room_id: string;
  player_id: string | null;
  event_type: GameEvent;
  event_data: Record<string, unknown>;
  round_number: number;
  created_at: string;
}

// ============================================
// TIPOS DE CHAT
// ============================================

export type ChatMessageType = 'text' | 'system' | 'emoji';

export interface ChatMessage {
  id: string;
  room_id: string;
  player_id: string | null;
  username: string;
  message: string;
  message_type: ChatMessageType;
  created_at: string;
}

// ============================================
// TIPOS DE AÇÃO DO JOGO
// ============================================

export type ActionType =
  | 'roll_dice'
  | 'draw_card'
  | 'play_card'
  | 'activate_card'
  | 'defend'
  | 'pass_turn'
  | 'use_ability';

export interface GameAction {
  type: ActionType;
  player_id: string;
  card_id?: string;
  target_player_id?: string;
  target_team_id?: string;
  data?: Record<string, unknown>;
}

export interface ActionResult {
  success: boolean;
  message: string;
  events: GameEventRecord[];
  state_changes: Partial<GameState>;
}

// ============================================
// TIPOS DE PARTIDA SALVA
// ============================================

export interface SavedGame {
  id: string;
  room_id: string;
  name: string | null;
  game_state: GameState;
  players: GamePlayer[];
  winner_team_id: string | null;
  duration_seconds: number | null;
  saved_at: string;
}

// ============================================
// TIPOS DE RESPOSTA DA API
// ============================================

export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  per_page: number;
}

// ============================================
// CONSTANTES DO JOGO
// ============================================

export const GAME_CONSTANTS = {
  MIN_TEAMS: 2,
  MAX_TEAMS: 8,
  MIN_PLAYERS_PER_TEAM: 2,
  MAX_PLAYERS_PER_TEAM: 8,
  INITIAL_CARDS: 1,
  MAX_HAND_SIZE: 7,
  DICE_SIDES: 20,
  DRAW_THRESHOLDS: {
    ONE_CARD: [1, 5, 10],
    TWO_CARDS: [15, 20],
  },
} as const;
