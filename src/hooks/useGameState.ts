// ============================================
// SOBREVIVENTES - Hook de Estado do Jogo
// ============================================

'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import {
  GameState,
  GamePlayer,
  GameTeam,
  Card,
  DiceRoll,
  GamePhase,
} from '@/lib/types';
import {
  createInitialState,
  startGame,
  processDiceRoll,
  drawCards,
  createDeck,
} from '@/lib/gameLogic';
import { getBotDecision, updateBotMemory, recordBeingAttacked, recordAllyDeath, recordRoundComplete } from '@/lib/botAI';

interface UseGameStateProps {
  roomId: string;
  playerId: string;
}

interface UseGameStateReturn {
  gameState: GameState | null;
  teams: GameTeam[];
  currentPlayer: GamePlayer | null;
  isMyTurn: boolean;
  isBotTurn: boolean;
  diceValue: number | null;
  isRolling: boolean;
  selectedCardId: string | null;
  botThinking: boolean;

  // Ações
  initializeGame: (teams: GameTeam[]) => void;
  rollDice: () => void;
  selectCard: (cardId: string | null) => void;
  playCard: (targetPlayerId?: string) => void;
  passTurn: () => void;

  // Ações para bots
  botRollDice: (value: number) => void;
  botPlayCard: (cardId: string, targetPlayerId?: string) => void;
  botPassTurn: () => void;

  // Setters
  setTeams: (teams: GameTeam[]) => void;
  setCurrentPlayer: (player: GamePlayer) => void;
}

export function useGameState({
  roomId,
  playerId,
}: UseGameStateProps): UseGameStateReturn {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [teams, setTeams] = useState<GameTeam[]>([]);
  const [currentPlayer, setCurrentPlayer] = useState<GamePlayer | null>(null);
  const [diceValue, setDiceValue] = useState<number | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [botThinking, setBotThinking] = useState(false);

  const botTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Verificar se é a vez do jogador humano
  const isMyTurn = gameState?.current_player_id === playerId;

  // Verificar se é a vez de um bot
  const isBotTurn = useCallback(() => {
    if (!gameState || !gameState.current_player_id) return false;
    const allPlayers = teams.flatMap(t => t.players);
    const player = allPlayers.find(p => p.id === gameState.current_player_id);
    return player?.is_bot === true;
  }, [gameState, teams])();

  // Encontrar o jogador atual
  const findCurrentPlayer = useCallback(
    (allTeams: GameTeam[], pid: string): GamePlayer | null => {
      const allPlayers = allTeams.flatMap(t => t.players);
      return allPlayers.find(p => p.id === pid) || null;
    },
    []
  );

  // Inicializar jogo
  const initializeGame = useCallback(
    (initialTeams: GameTeam[]) => {
      const state = createInitialState(roomId);
      const { updatedState, updatedTeams } = startGame(state, initialTeams);

      setGameState(updatedState);
      setTeams(updatedTeams);

      // Encontrar jogador atual
      const player = findCurrentPlayer(updatedTeams, updatedState.current_player_id || '');
      if (player) {
        setCurrentPlayer(player);
      }
    },
    [roomId, findCurrentPlayer]
  );

  // Rolar dados (jogador humano)
  const rollDice = useCallback(() => {
    if (!gameState || !isMyTurn || isRolling) return;

    setIsRolling(true);

    setTimeout(() => {
      const value = Math.floor(Math.random() * 20) + 1;
      setDiceValue(value);
      setIsRolling(false);

      if (currentPlayer) {
        const { updatedPlayer, updatedDeck } = processDiceRoll(
          currentPlayer,
          gameState.deck,
          value
        );

        setGameState(prev => prev ? {
          ...prev,
          deck: updatedDeck,
          current_phase: 'play',
        } : null);

        setCurrentPlayer(updatedPlayer);

        setTeams(prev =>
          prev.map(team => ({
            ...team,
            players: team.players.map(p =>
              p.id === currentPlayer.id ? updatedPlayer : p
            ),
          }))
        );
      }
    }, 1000);
  }, [gameState, isMyTurn, isRolling, currentPlayer]);

  // Rolar dado para bot (com valor pré-definido)
  const botRollDice = useCallback(
    (value: number) => {
      if (!gameState || !currentPlayer || !currentPlayer.is_bot) return;

      setIsRolling(true);

      setTimeout(() => {
        setDiceValue(value);
        setIsRolling(false);

        const { updatedPlayer, updatedDeck } = processDiceRoll(
          currentPlayer,
          gameState.deck,
          value
        );

        // Atualizar memória com awareness de rodada
        let finalPlayer = updatedPlayer;
        if (updatedPlayer.bot_memory) {
          const updatedMemory = recordRoundComplete(updatedPlayer);
          finalPlayer = { ...updatedPlayer, bot_memory: updatedMemory };
        }

        setGameState(prev => prev ? {
          ...prev,
          deck: updatedDeck,
          current_phase: 'play',
        } : null);

        setCurrentPlayer(finalPlayer);

        setTeams(prev =>
          prev.map(team => ({
            ...team,
            players: team.players.map(p =>
              p.id === currentPlayer.id ? finalPlayer : p
            ),
          }))
        );
      }, 800);
    },
    [gameState, currentPlayer]
  );

  // Selecionar carta
  const selectCard = useCallback((cardId: string | null) => {
    setSelectedCardId(cardId);
  }, []);

  // Jogar carta (humano)
  const playCard = useCallback(
    (targetPlayerId?: string) => {
      if (!gameState || !currentPlayer || !selectedCardId) return;

      const card = currentPlayer.hand.find(c => c.instance_id === selectedCardId);
      if (!card) return;

      const updatedHand = currentPlayer.hand.filter(
        c => c.instance_id !== selectedCardId
      );
      const updatedPlayer = { ...currentPlayer, hand: updatedHand };

      const fieldCard = {
        card,
        owner_id: currentPlayer.id,
        owner_team_id: currentPlayer.team_id,
        activated_at: Date.now(),
      };

      setGameState(prev => prev ? {
        ...prev,
        field_cards: [...prev.field_cards, fieldCard],
        discard: [...prev.discard, card],
      } : null);

      setCurrentPlayer(updatedPlayer);
      setSelectedCardId(null);

      setTeams(prev =>
        prev.map(team => ({
          ...team,
          players: team.players.map(p =>
            p.id === currentPlayer.id ? updatedPlayer : p
          ),
        }))
      );
    },
    [gameState, currentPlayer, selectedCardId]
  );

  // Jogar carta para bot
  const botPlayCard = useCallback(
    (cardId: string, targetPlayerId?: string) => {
      if (!gameState || !currentPlayer || !currentPlayer.is_bot) return;

      const card = currentPlayer.hand.find(c => c.instance_id === cardId);
      if (!card) return;

      const updatedHand = currentPlayer.hand.filter(
        c => c.instance_id !== cardId
      );

      // Calcular contexto para memória
      const allPlayers = teams.flatMap(t => t.players);
      const enemies = allPlayers.filter(p => p.is_alive && p.team_id !== currentPlayer.team_id);
      const allies = allPlayers.filter(p => p.is_alive && p.team_id === currentPlayer.team_id && p.id !== currentPlayer.id);

      // Atualizar memória do bot
      const updatedMemory = updateBotMemory(currentPlayer, {
        round: gameState.current_round,
        hand_size: updatedHand.length,
        ally_count: allies.length,
        enemy_count: enemies.length,
        action: 'play_card',
        card_type: card.type,
        target_id: targetPlayerId,
        outcome: 'unknown',
      });

      const updatedPlayer = {
        ...currentPlayer,
        hand: updatedHand,
        bot_memory: updatedMemory,
      };

      const fieldCard = {
        card,
        owner_id: currentPlayer.id,
        owner_team_id: currentPlayer.team_id,
        activated_at: Date.now(),
      };

      setGameState(prev => prev ? {
        ...prev,
        field_cards: [...prev.field_cards, fieldCard],
        discard: [...prev.discard, card],
      } : null);

      setCurrentPlayer(updatedPlayer);

      setTeams(prev =>
        prev.map(team => ({
          ...team,
          players: team.players.map(p =>
            p.id === currentPlayer.id ? updatedPlayer : p
          ),
        }))
      );
    },
    [gameState, currentPlayer, teams]
  );

  // Passar vez (humano)
  const passTurn = useCallback(() => {
    if (!gameState || !currentPlayer || !isMyTurn) return;

    const allPlayers = teams.flatMap(t => t.players);
    const currentIndex = gameState.turn_order.indexOf(currentPlayer.id);
    let nextIndex = (currentIndex + 1) % gameState.turn_order.length;

    let attempts = 0;
    let nextPlayerId: string | null = null;

    while (attempts < gameState.turn_order.length) {
      const candidateId = gameState.turn_order[nextIndex];
      const candidate = allPlayers.find(p => p.id === candidateId);

      if (candidate && candidate.is_alive) {
        nextPlayerId = candidateId;
        break;
      }

      nextIndex = (nextIndex + 1) % gameState.turn_order.length;
      attempts++;
    }

    if (nextPlayerId) {
      setGameState(prev => prev ? {
        ...prev,
        current_player_id: nextPlayerId,
        current_phase: 'draw',
        current_round: prev.current_round + 1,
      } : null);

      setDiceValue(null);
      setSelectedCardId(null);
    }
  }, [gameState, currentPlayer, isMyTurn, teams]);

  // Passar vez para bot
  const botPassTurn = useCallback(() => {
    if (!gameState || !currentPlayer || !currentPlayer.is_bot) return;

    // Registrar passada na memória
    if (currentPlayer.bot_memory) {
      const allPlayers = teams.flatMap(t => t.players);
      const enemies = allPlayers.filter(p => p.is_alive && p.team_id !== currentPlayer.team_id);
      const allies = allPlayers.filter(p => p.is_alive && p.team_id === currentPlayer.team_id && p.id !== currentPlayer.id);

      const updatedMemory = updateBotMemory(currentPlayer, {
        round: gameState.current_round,
        hand_size: currentPlayer.hand.length,
        ally_count: allies.length,
        enemy_count: enemies.length,
        action: 'pass_turn',
        outcome: 'unknown',
      });

      const updatedPlayer = { ...currentPlayer, bot_memory: updatedMemory };
      setTeams(prev =>
        prev.map(team => ({
          ...team,
          players: team.players.map(p =>
            p.id === currentPlayer.id ? updatedPlayer : p
          ),
        }))
      );
    }

    const allPlayers = teams.flatMap(t => t.players);
    const currentIndex = gameState.turn_order.indexOf(currentPlayer.id);
    let nextIndex = (currentIndex + 1) % gameState.turn_order.length;

    let attempts = 0;
    let nextPlayerId: string | null = null;

    while (attempts < gameState.turn_order.length) {
      const candidateId = gameState.turn_order[nextIndex];
      const candidate = allPlayers.find(p => p.id === candidateId);

      if (candidate && candidate.is_alive) {
        nextPlayerId = candidateId;
        break;
      }

      nextIndex = (nextIndex + 1) % gameState.turn_order.length;
      attempts++;
    }

    if (nextPlayerId) {
      setGameState(prev => prev ? {
        ...prev,
        current_player_id: nextPlayerId,
        current_phase: 'draw',
        current_round: prev.current_round + 1,
      } : null);

      setDiceValue(null);
      setSelectedCardId(null);
    }
  }, [gameState, currentPlayer, teams]);

  // Efeito para controlar turnos dos bots
  useEffect(() => {
    if (!gameState || !gameState.current_player_id || teams.length === 0) return;

    const allPlayers = teams.flatMap(t => t.players);
    const activePlayer = allPlayers.find(p => p.id === gameState.current_player_id);

    // Se não é bot, não fazer nada
    if (!activePlayer?.is_bot) {
      setBotThinking(false);
      return;
    }

    // Se é bot, executar ações automaticamente
    if (gameState.current_phase === 'draw' && !isRolling && diceValue === null) {
      setBotThinking(true);

      // Delay para "pensar"
      botTimeoutRef.current = setTimeout(() => {
        const decision = getBotDecision(activePlayer, gameState, teams);

        if (decision) {
          if (decision.type === 'roll_dice') {
            // Rolar dado
            const value = Math.floor(Math.random() * 20) + 1;
            botRollDice(value);

            // Após rolar, decidir se joga carta
            setTimeout(() => {
              const postRollDecision = getBotDecision(activePlayer, gameState, teams);
              if (postRollDecision) {
                if (postRollDecision.type === 'play_card' && postRollDecision.card_id) {
                  botPlayCard(postRollDecision.card_id, postRollDecision.target_player_id);
                  setTimeout(() => botPassTurn(), 500);
                } else {
                  botPassTurn();
                }
              } else {
                botPassTurn();
              }
            }, 1500);
          } else if (decision.type === 'play_card' && decision.card_id) {
            botPlayCard(decision.card_id, decision.target_player_id);
            setTimeout(() => botPassTurn(), 500);
          } else {
            botPassTurn();
          }
        } else {
          botPassTurn();
        }
      }, 1000);
    }

    return () => {
      if (botTimeoutRef.current) {
        clearTimeout(botTimeoutRef.current);
      }
    };
  }, [gameState, teams, isRolling, diceValue, botRollDice, botPlayCard, botPassTurn]);

  // Sincronizar jogador atual
  useEffect(() => {
    if (gameState && teams.length > 0) {
      const player = findCurrentPlayer(teams, playerId);
      if (player) {
        setCurrentPlayer(player);
      }
    }
  }, [gameState, teams, playerId, findCurrentPlayer]);

  return {
    gameState,
    teams,
    currentPlayer,
    isMyTurn,
    isBotTurn,
    diceValue,
    isRolling,
    selectedCardId,
    botThinking,
    initializeGame,
    rollDice,
    selectCard,
    playCard,
    passTurn,
    botRollDice,
    botPlayCard,
    botPassTurn,
    setTeams,
    setCurrentPlayer,
  };
}
