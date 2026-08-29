import { create } from "zustand";
import type {
  Card,
  CardColor,
  CardDrawnPayload,
  CardPlayedPayload,
  GameSocketEvent,
  GameState as GameStateResponse,
  GameStatus,
  HandUpdatedPayload,
  PlayerJoinedPayload,
  PlayerLeftPayload,
  TurnEntry,
  UnoSaidPayload,
  UnoChallengedPayload,
} from "../types";

export interface PlayerSeat {
  cardCount: number;
  unoCalled: boolean;
}

/**
 * Estado de la partida en el cliente.
 *
 * Reglas de diseno (PLAN-FRONTEND §6):
 *  - `myHand` es la unica mano con cartas reales; las ajenas solo `cardCount`.
 *  - `players` esta indexado por username (así lo expone GET /state).
 *  - `usernameById` se construye desde GET /players y eventos `player-joined`.
 *  - Se hidrata con GET (/state + /hand) y luego se actualiza SOLO con eventos
 *    de socket (los reducers applyX delatan ese pipeline). Nunca mezclar
 *    lecturas parciales.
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
  /**
   * Color activo tras un comodin. El backend lo rastrea (turn.service fija
   * activeColor al jugar un comodin) y lo envia en /state y en cada broadcast
   * (active_color, withTurnInfo). Aqui se sigue esa fuente de verdad; el unico
   * caso "local" es el optimismo al jugar YO un comodin (WildColorPicker fija
   * el color antes del ACK) — y se revierte si el servidor rechaza la jugada.
   */
  activeColor: CardColor | null;
  /**
   * Ultimo evento de socket aplicado. Lo registran los reducers applyX y lo
   * consume el hook de animaciones de la mesa (feature/fe-gsap-animations).
   */
  lastEvent: GameSocketEvent | null;

  // Setters base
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
  setActiveColor: (color: CardColor | null) => void;
  reset: () => void;

  // Reducers de hidratacion y eventos de socket
  hydrateFromState: (state: GameStateResponse) => void;
  applyPlayerJoined: (payload: PlayerJoinedPayload) => void;
  applyCardPlayed: (payload: CardPlayedPayload) => void;
  applyCardDrawn: (payload: CardDrawnPayload) => void;
  applyUnoSaid: (payload: UnoSaidPayload) => void;
  applyUnoChallenged: (payload: UnoChallengedPayload) => void;
  applyPlayerLeft: (payload: PlayerLeftPayload) => void;
  applyHandUpdated: (payload: HandUpdatedPayload) => void;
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
  activeColor: null as CardColor | null,
  lastEvent: null as GameSocketEvent | null,
};

/** Quita la PRIMERA copia de una carta (color+value) de la mano. */
const removeFirst = (hand: Card[], card: Card): Card[] => {
  const index = hand.findIndex((c) => c.color === card.color && c.value === card.value);
  return index === -1 ? hand : hand.filter((_, i) => i !== index);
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
  setActiveColor: (activeColor) => set({ activeColor }),
  reset: () => set(initialState),

  hydrateFromState: (state) =>
    set({
      gameId: state.game_id,
      status: state.state,
      currentPlayer: state.current_player,
      direction: state.direction,
      topCard: state.top_card,
      deckRemaining: state.deck_remaining,
      players: Object.fromEntries(
        Object.entries(state.players).map(([name, info]) => [
          name,
          { cardCount: info.cards, unoCalled: info.uno_called },
        ])
      ),
      turnHistory: state.turn_history,
      winner: state.winner,
      scores: state.scores,
      activeColor: state.active_color,
    }),

  applyPlayerJoined: ({ user_id, user }) =>
    set((state) => ({
      usernameById: { ...state.usernameById, [user_id]: user },
      players: {
        ...state.players,
        [user]: state.players[user] ?? { cardCount: 0, unoCalled: false },
      },
      lastEvent: { name: "player-joined", payload: { user_id, user } },
    })),

  applyCardPlayed: (payload) =>
    set((state) => {
      const isMine = state.myUserId === payload.user_id;
      let nextPlayers = {
        ...state.players,
        // Al jugar, la mano cambia y el backend resetea unoCalled -> el badge
        // UNO se apaga hasta que el jugador vuelva a tener 1 carta.
        [payload.user]: {
          ...(state.players[payload.user] ?? { unoCalled: false }),
          cardCount: payload.cards,
          unoCalled: false,
        },
      };
      // Penalidad (draw2/wild4): el jugador afectado robo cartas; el broadcast
      // publica solo su conteo (sus cartas llegan por 'hand-updated' privado).
      if (payload.penalty) {
        const penaltyUser =
          state.usernameById[payload.penalty.user_id] ?? `player-${payload.penalty.user_id}`;
        nextPlayers = {
          ...nextPlayers,
          [penaltyUser]: {
            ...(nextPlayers[penaltyUser] ?? { unoCalled: false }),
            cardCount: (nextPlayers[penaltyUser]?.cardCount ?? 0) + payload.penalty.card_count,
            // Robo por penalidad -> el badge UNO se apaga (la mano crecio).
            unoCalled: false,
          },
        };
      }
      const entry: TurnEntry = {
        type: "play",
        userId: payload.user_id,
        card: payload.card,
        at: new Date().toISOString(),
      };
      // El color activo lo define el backend (active_color del payload).
      const activeColor = payload.active_color ?? null;

      if (payload.game_over) {
        const winnerName =
          payload.winner != null
            ? (state.usernameById[payload.winner] ?? `player-${payload.winner}`)
            : null;
        return {
          status: "finished" as GameStatus,
          topCard: payload.card,
          currentPlayer: payload.current_player,
          direction: payload.direction,
          deckRemaining: payload.deck_remaining,
          players: nextPlayers,
          turnHistory: [...state.turnHistory, entry],
          winner: winnerName,
          scores:
            winnerName && payload.score != null
              ? { [winnerName]: payload.score }
              : state.scores,
          activeColor,
          lastEvent: { name: "card-played", payload },
          myHand: isMine
            ? removeFirst(state.myHand, payload.card)
            : state.myHand,
        };
      }

      return {
        topCard: payload.card,
        currentPlayer: payload.current_player,
        direction: payload.direction,
        deckRemaining: payload.deck_remaining,
        players: nextPlayers,
        turnHistory: [...state.turnHistory, entry],
        activeColor,
        lastEvent: { name: "card-played", payload },
        myHand: isMine ? removeFirst(state.myHand, payload.card) : state.myHand,
      };
    }),

  applyCardDrawn: (payload) =>
    set((state) => ({
      deckRemaining: payload.deck_remaining,
      currentPlayer: payload.current_player,
      direction: payload.direction,
      players: {
        ...state.players,
        [payload.user]: {
          ...(state.players[payload.user] ?? { unoCalled: false }),
          cardCount: payload.cards,
          // Al robar la mano crece -> el badge UNO se apaga (backend lo resetea).
          unoCalled: false,
        },
      },
      // H25: la carta robada NO viaja en el broadcast; mi mano se actualiza
      // con el evento PRIVADO hand-updated (mano completa).
      myHand: state.myHand,
      turnHistory: [
        ...state.turnHistory,
        { type: "draw", userId: payload.user_id, at: new Date().toISOString() },
      ],
      lastEvent: { name: "card-drawn", payload },
    })),

  applyUnoSaid: (payload) =>
    set((state) => ({
      players: {
        ...state.players,
        [payload.user]: { ...(state.players[payload.user] ?? { cardCount: 0 }), unoCalled: true },
      },
      lastEvent: { name: "uno-said", payload },
    })),

  applyUnoChallenged: (payload) =>
    set((state) => {
      const challengedUser =
        state.usernameById[payload.challenged] ?? `player-${payload.challenged}`;
      return {
        deckRemaining: payload.deck_remaining,
        players: {
          ...state.players,
          [challengedUser]: {
            ...(state.players[challengedUser] ?? { unoCalled: false }),
            cardCount: payload.cards,
            // El desafiado roba 2: su mano crece y el badge UNO se apaga.
            unoCalled: false,
          },
        },
        lastEvent: { name: "uno-challenged", payload },
      };
    }),

  applyPlayerLeft: (payload) =>
    set((state) => {
      // El que se fue deja de estar en la mesa.
      const players = { ...state.players };
      delete players[payload.user];
      const usernameById = { ...state.usernameById };
      delete usernameById[payload.user_id];

      // Si quedo <2 jugadores, el backend marca game_over: true. Desde H31 el
      // abandono NO deja ganador (winner ausente): la partida termina y el
      // leaderboard no se contamina con victorias de 0 puntos.
      if (payload.game_over) {
        const winnerName =
          payload.winner != null
            ? (state.usernameById[payload.winner] ?? `player-${payload.winner}`)
            : null;
        return {
          status: "finished" as GameStatus,
          players,
          usernameById,
          currentPlayer: payload.current_player,
          direction: payload.direction,
          deckRemaining: payload.deck_remaining,
          winner: winnerName,
          scores:
            winnerName && payload.score != null
              ? { [winnerName]: payload.score }
              : state.scores,
          lastEvent: { name: "player-left", payload },
        };
      }

      return {
        players,
        usernameById,
        currentPlayer: payload.current_player,
        direction: payload.direction,
        deckRemaining: payload.deck_remaining,
        lastEvent: { name: "player-left", payload },
      };
    }),

  applyHandUpdated: ({ hand }) =>
    set((state) => ({
      myHand: hand,
      players: state.myUsername
        ? {
            ...state.players,
            [state.myUsername]: {
              ...(state.players[state.myUsername] ?? { unoCalled: false }),
              cardCount: hand.length,
              // Penalidad recibida: la mano crecio y el badge UNO se apaga.
              unoCalled: false,
            },
          }
        : state.players,
    })),
}));
