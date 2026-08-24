import { create } from "zustand";
import type { Card, GameStatus, TurnEntry } from "../types";

export interface PlayerSeat {
  cardCount: number;
  unoCalled: boolean;
}

/**
 * Estado de la partida en el cliente. Es un ESQUELETO tipado: la logica que
 * lo hidrata (desde GET /state + /hand) y lo actualiza con eventos de socket
 * se implementa en `feature/fe-socket-integration` y `feature/fe-game-table-ui`.
 *
 * Reglas de diseno (PLAN-FRONTEND §6):
 *  - `myHand` es la unica mano con cartas reales; las ajenas solo `cardCount`.
 *  - `players` esta indexado por username (así lo expone GET /state).
 *  - `usernameById` se construye desde GET /players y eventos `player-joined`
 *    (el backend ajusta /players para incluir user_id).
 *  - Selectors puntuales en los componentes (nunca suscribirse al store completo).
 */
interface GameStoreState {
  gameId: number | null;
  status: GameStatus | null;
  currentPlayer: string | null;
  direction: 1 | -1;
  topCard: Card | null;
  deckRemaining: number;
  players: Record<string, PlayerSeat>;
  myHand: Card[];
  myUserId: number | null;
  myUsername: string | null;
  usernameById: Record<number, string>;
  turnHistory: TurnEntry[];
  winner: string | null;
  scores: Record<string, number> | null;

  setGameId: (gameId: number) => void;
  setStatus: (status: GameStatus) => void;
  setCurrentPlayer: (currentPlayer: string | null) => void;
  setDirection: (direction: 1 | -1) => void;
  setTopCard: (topCard: Card | null) => void;
  setDeckRemaining: (deckRemaining: number) => void;
  setPlayers: (players: Record<string, PlayerSeat>) => void;
  setMyHand: (hand: Card[]) => void;
  setMyIdentity: (userId: number | null, username: string | null) => void;
  setUsernameById: (map: Record<number, string>) => void;
  setTurnHistory: (history: TurnEntry[]) => void;
  setWinner: (winner: string | null) => void;
  setScores: (scores: Record<string, number> | null) => void;
  reset: () => void;
}

const initialState = {
  gameId: null,
  status: null as GameStatus | null,
  currentPlayer: null as string | null,
  direction: 1 as 1 | -1,
  topCard: null as Card | null,
  deckRemaining: 0,
  players: {} as Record<string, PlayerSeat>,
  myHand: [] as Card[],
  myUserId: null as number | null,
  myUsername: null as string | null,
  usernameById: {} as Record<number, string>,
  turnHistory: [] as TurnEntry[],
  winner: null as string | null,
  scores: null as Record<string, number> | null,
};

export const useGameStore = create<GameStoreState>()((set) => ({
  ...initialState,

  setGameId: (gameId) => set({ gameId }),
  setStatus: (status) => set({ status }),
  setCurrentPlayer: (currentPlayer) => set({ currentPlayer }),
  setDirection: (direction) => set({ direction }),
  setTopCard: (topCard) => set({ topCard }),
  setDeckRemaining: (deckRemaining) => set({ deckRemaining }),
  setPlayers: (players) => set({ players }),
  setMyHand: (myHand) => set({ myHand }),
  setMyIdentity: (myUserId, myUsername) => set({ myUserId, myUsername }),
  setUsernameById: (usernameById) => set({ usernameById }),
  setTurnHistory: (turnHistory) => set({ turnHistory }),
  setWinner: (winner) => set({ winner }),
  setScores: (scores) => set({ scores }),
  reset: () => set(initialState),
}));
