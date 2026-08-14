// ============================================
// SOBREVIVENTES - Hook de Estado do Jogo
// ============================================

'use client';

import { useState, useCallback, useEffect } from 'react';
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

interface UseGameStateProps {
  roomId: string;
  playerId: string;
}

interface UseGameStateReturn {
  gameState: GameState | null;
  teams: GameTeam[];
  currentPlayer: GamePlayer | null;
  isMyTurn: boolean;
  diceValue: number | null;
  isRolling: boolean;
  selectedCardId: string | null;

  // Ações
  initializeGame: (teams: GameTeam[]) => void;
  rollDice: () => void;
  selectCard: (cardId: string | null) => void;
  playCard: (targetPlayerId?: string) => void;
  passTurn: () => void;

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

  // Verificar se é a vez do jogador
  const isMyTurn = gameState?.current_player_id === playerId;

  // Inicializar jogo
  const initializeGame = useCallback(
    (initialTeams: GameTeam[]) => {
      const state = createInitialState(roomId);
      const { updatedState, updatedTeams } = startGame(state, initialTeams);

      setGameState(updatedState);
      setTeams(updatedTeams);

      // Encontrar jogador atual
      const allPlayers = updatedTeams.flatMap(t => t.players);
      const player = allPlayers.find(p => p.user_id === playerId);
      if (player) {
        setCurrentPlayer(player);
      }
    },
    [roomId, playerId]
  );

  // Rolar dados
  const rollDice = useCallback(() => {
    if (!gameState || !isMyTurn || isRolling) return;

    setIsRolling(true);

    // Simular rolagem
    setTimeout(() => {
      const value = Math.floor(Math.random() * 20) + 1;
      setDiceValue(value);
      setIsRolling(false);

      // Processar compra de cartas
      if (currentPlayer) {
        const { updatedPlayer, updatedDeck, cardsDrawn } = processDiceRoll(
          currentPlayer,
          gameState.deck,
          value
        );

        // Atualizar estado
        setGameState(prev => prev ? {
          ...prev,
          deck: updatedDeck,
          current_phase: 'play',
        } : null);

        setCurrentPlayer(updatedPlayer);

        // Atualizar time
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

  // Selecionar carta
  const selectCard = useCallback((cardId: string | null) => {
    setSelectedCardId(cardId);
  }, []);

  // Jogar carta
  const playCard = useCallback(
    (targetPlayerId?: string) => {
      if (!gameState || !currentPlayer || !selectedCardId) return;

      const card = currentPlayer.hand.find(c => c.instance_id === selectedCardId);
      if (!card) return;

      // Remover carta da mão
      const updatedHand = currentPlayer.hand.filter(
        c => c.instance_id !== selectedCardId
      );
      const updatedPlayer = { ...currentPlayer, hand: updatedHand };

      // Adicionar ao campo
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

      // Atualizar time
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

  // Passar vez
  const passTurn = useCallback(() => {
    if (!gameState || !currentPlayer || !isMyTurn) return;

    // Encontrar próximo jogador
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

  // Sincronizar jogador atual
  useEffect(() => {
    if (gameState && teams.length > 0) {
      const allPlayers = teams.flatMap(t => t.players);
      const player = allPlayers.find(p => p.user_id === playerId);
      if (player) {
        setCurrentPlayer(player);
      }
    }
  }, [gameState, teams, playerId]);

  return {
    gameState,
    teams,
    currentPlayer,
    isMyTurn,
    diceValue,
    isRolling,
    selectedCardId,
    initializeGame,
    rollDice,
    selectCard,
    playCard,
    passTurn,
    setTeams,
    setCurrentPlayer,
  };
}
