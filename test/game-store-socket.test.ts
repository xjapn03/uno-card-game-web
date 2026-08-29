import { beforeEach, describe, expect, it } from "vitest";
import { useGameStore } from "../src/store/game.store";
import type { Card, CardPlayedPayload, GameState as GameStateResponse } from "../src/types";

const seedStore = () => {
  const store = useGameStore.getState();
  store.reset();
  store.setGameId(4);
  store.setStatus("active");
  store.setMyIdentity(1, "alice");
  store.setUsernameById({ 1: "alice", 2: "bob" });
  store.setPlayers({
    alice: { cardCount: 3, unoCalled: false },
    bob: { cardCount: 5, unoCalled: false },
  });
  store.setMyHand([
    { color: "red", value: "3" },
    { color: "blue", value: "5" },
    { color: "yellow", value: "skip" },
  ]);
  store.setTopCard({ color: "red", value: "7" });
  store.setDirection(1);
  store.setCurrentPlayer("alice");
  store.setDeckRemaining(40);
};

describe("game.store · reducers de eventos de socket", () => {
  beforeEach(() => {
    useGameStore.getState().reset();
  });

  describe("hydrateFromState", () => {
    it("mapea el estado publico de GET /state al store", () => {
      // Arrange
      const state: GameStateResponse = {
        game_id: 4,
        state: "active",
        current_player: "bob",
        direction: -1,
        players: {
          alice: { cards: 3, uno_called: true },
          bob: { cards: 5, uno_called: false },
        },
        top_card: { color: "green", value: "8" },
        deck_remaining: 33,
        turn_history: [],
        winner: null,
        scores: null,
        active_color: null,
      };

      // Act
      useGameStore.getState().hydrateFromState(state);

      // Assert
      const s = useGameStore.getState();
      expect(s.status).toBe("active");
      expect(s.currentPlayer).toBe("bob");
      expect(s.direction).toBe(-1);
      expect(s.topCard).toEqual({ color: "green", value: "8" });
      expect(s.deckRemaining).toBe(33);
      expect(s.players).toEqual({
        alice: { cardCount: 3, unoCalled: true },
        bob: { cardCount: 5, unoCalled: false },
      });
    });
  });

  describe("applyPlayerJoined", () => {
    it("agrega el jugador al roster y a usernameById", () => {
      // Arrange
      useGameStore.getState().setMyIdentity(1, "alice");
      useGameStore.getState().setPlayers({ alice: { cardCount: 2, unoCalled: false } });

      // Act
      useGameStore.getState().applyPlayerJoined({ user_id: 3, user: "carlos" });

      // Assert
      const s = useGameStore.getState();
      expect(s.usernameById[3]).toBe("carlos");
      expect(s.players.carlos).toEqual({ cardCount: 0, unoCalled: false });
    });
  });

  describe("applyCardPlayed", () => {
    it("actualiza mesa, turno, mazo y conteo del jugador", () => {
      // Arrange
      seedStore();
      const payload: CardPlayedPayload = {
        user_id: 1,
        user: "alice",
        card: { color: "red", value: "3" },
        message: "Card played successfully",
        current_player: "bob",
        direction: 1,
        deck_remaining: 39,
        cards: 2,
      };

      // Act
      useGameStore.getState().applyCardPlayed(payload);

      // Assert
      const s = useGameStore.getState();
      expect(s.topCard).toEqual({ color: "red", value: "3" });
      expect(s.currentPlayer).toBe("bob");
      expect(s.deckRemaining).toBe(39);
      expect(s.players.alice.cardCount).toBe(2);
      expect(s.myHand).toEqual([
        { color: "blue", value: "5" },
        { color: "yellow", value: "skip" },
      ]);
      expect(s.turnHistory.at(-1)).toMatchObject({ type: "play", userId: 1 });
    });

    it("no toca la mano propia cuando juega otro jugador", () => {
      // Arrange
      seedStore();
      const payload: CardPlayedPayload = {
        user_id: 2,
        user: "bob",
        card: { color: "red", value: "7" },
        message: "Card played successfully",
        current_player: "alice",
        direction: 1,
        deck_remaining: 39,
        cards: 4,
      };

      // Act
      useGameStore.getState().applyCardPlayed(payload);

      // Assert
      expect(useGameStore.getState().myHand).toHaveLength(3);
      expect(useGameStore.getState().players.bob.cardCount).toBe(4);
    });

    it("cierra la partida con game_over (ganador + puntaje)", () => {
      // Arrange
      seedStore();
      const payload: CardPlayedPayload = {
        user_id: 2,
        user: "bob",
        card: { color: "red", value: "7" },
        message: "Card played successfully",
        game_over: true,
        winner: 2,
        score: 120,
        current_player: "bob",
        direction: 1,
        deck_remaining: 39,
        cards: 0,
      };

      // Act
      useGameStore.getState().applyCardPlayed(payload);

      // Assert
      const s = useGameStore.getState();
      expect(s.status).toBe("finished");
      expect(s.winner).toBe("bob");
      expect(s.scores).toEqual({ bob: 120 });
    });
  });

  describe("applyCardDrawn", () => {
    it("la carta robada llega por el canal privado hand-updated (no en el broadcast)", () => {
      // Arrange
      seedStore();
      const drawn = { color: "wild", value: "wild4" } as const;

      // Act: broadcast publico SIN la carta (H25).
      useGameStore.getState().applyCardDrawn({
        user_id: 1,
        user: "alice",
        message: "Card drawn successfully",
        current_player: "bob",
        direction: 1,
        deck_remaining: 38,
        cards: 4,
      });
      // El canal privado entrega la mano completa al jugador.
      useGameStore.getState().applyHandUpdated({
        game_id: 4,
        hand: [...useGameStore.getState().myHand, drawn],
      });

      // Assert
      const s = useGameStore.getState();
      expect(s.myHand).toHaveLength(4);
      expect(s.myHand.at(-1)).toEqual(drawn);
      expect(s.deckRemaining).toBe(38);
      expect(s.players.alice.cardCount).toBe(4);
    });

    it("avanza el turno y registra el historial al robar", () => {
      // Arrange
      seedStore();

      // Act
      useGameStore.getState().applyCardDrawn({
        user_id: 1,
        user: "alice",
        message: "Card drawn successfully",
        current_player: "bob",
        direction: -1,
        deck_remaining: 38,
        cards: 4,
      });

      // Assert
      const s = useGameStore.getState();
      expect(s.currentPlayer).toBe("bob");
      expect(s.direction).toBe(-1);
      expect(s.turnHistory.at(-1)).toMatchObject({ type: "draw", userId: 1 });
    });

    it("no revela la carta robada por un rival (el broadcast ni siquiera la trae)", () => {
      // Arrange
      seedStore();

      // Act: el payload publico de card-drawn no incluye la carta (H25).
      useGameStore.getState().applyCardDrawn({
        user_id: 2,
        user: "bob",
        message: "Card drawn successfully",
        current_player: "alice",
        direction: 1,
        deck_remaining: 38,
        cards: 6,
      });

      // Assert
      const s = useGameStore.getState();
      expect(s.myHand).toHaveLength(3);
      expect(s.players.bob.cardCount).toBe(6);
      expect(s.turnHistory.at(-1)).not.toHaveProperty("card");
    });
  });

  describe("activeColor (lo define el backend via active_color del payload)", () => {
    it("una carta de color fija el color activo", () => {
      // Arrange
      seedStore();

      // Act
      useGameStore.getState().applyCardPlayed({
        user_id: 1,
        user: "alice",
        card: { color: "green", value: "3" },
        message: "Card played successfully",
        current_player: "bob",
        direction: 1,
        deck_remaining: 39,
        cards: 2,
        active_color: "green",
      });

      // Assert
      expect(useGameStore.getState().activeColor).toBe("green");
    });

    it("un comodin usa el color activo elegido enviado por el backend", () => {
      // Arrange
      seedStore();

      // Act
      useGameStore.getState().applyCardPlayed({
        user_id: 1,
        user: "alice",
        card: { color: "wild", value: "wild" },
        message: "Card played successfully",
        current_player: "bob",
        direction: 1,
        deck_remaining: 39,
        cards: 2,
        active_color: "yellow",
      });

      // Assert
      expect(useGameStore.getState().activeColor).toBe("yellow");
    });

    it("sin active_color en el payload, el color activo queda en null", () => {
      // Arrange
      seedStore();

      // Act
      useGameStore.getState().applyCardPlayed({
        user_id: 2,
        user: "bob",
        card: { color: "wild", value: "wild4" },
        message: "Card played successfully",
        current_player: "alice",
        direction: 1,
        deck_remaining: 39,
        cards: 5,
      });

      // Assert
      expect(useGameStore.getState().activeColor).toBeNull();
    });
  });

  describe("applyHandUpdated (evento privado de penalidad)", () => {
    it("actualiza mi mano y mi conteo tras robar por penalidad", () => {
      // Arrange
      seedStore();
      const newHand: Card[] = [
        { color: "blue", value: "5" },
        { color: "yellow", value: "skip" },
        { color: "green", value: "2" },
      ];

      // Act
      useGameStore.getState().applyHandUpdated({ game_id: 4, hand: newHand });

      // Assert
      const s = useGameStore.getState();
      expect(s.myHand).toEqual(newHand);
      expect(s.players.alice.cardCount).toBe(3);
    });
  });

  describe("penalidad draw2/wild4 en applyCardPlayed", () => {
    it("actualiza el conteo del jugador afectado", () => {
      // Arrange
      seedStore();

      // Act
      // Contrato backend (game.socket.js): penalty.card_count = cartas robadas
      // de penalidad (2 para draw2), NO el total del afectado. El store SUMA
      // ese valor al conteo local previo (bob 5 del seed + 2 = 7).
      useGameStore.getState().applyCardPlayed({
        user_id: 1,
        user: "alice",
        card: { color: "red", value: "draw2" },
        message: "Card played successfully",
        current_player: "bob",
        direction: 1,
        deck_remaining: 38,
        cards: 2,
        active_color: "red",
        penalty: { user_id: 2, card_count: 2 },
      });

      // Assert
      const s = useGameStore.getState();
      expect(s.players.bob.cardCount).toBe(7);
      expect(s.players.alice.cardCount).toBe(2);
    });
  });

  describe("lastEvent (disparador de animaciones)", () => {
    it("applyCardPlayed registra el evento card-played", () => {
      // Arrange
      seedStore();
      const payload: CardPlayedPayload = {
        user_id: 1,
        user: "alice",
        card: { color: "red", value: "3" },
        message: "Card played successfully",
        current_player: "bob",
        direction: 1,
        deck_remaining: 39,
        cards: 2,
      };

      // Act
      useGameStore.getState().applyCardPlayed(payload);

      // Assert
      expect(useGameStore.getState().lastEvent).toMatchObject({ name: "card-played" });
    });

    it("applyCardDrawn registra el evento card-drawn", () => {
      // Arrange
      seedStore();

      // Act
      useGameStore.getState().applyCardDrawn({
        user_id: 1,
        user: "alice",
        message: "Card drawn successfully",
        current_player: "bob",
        direction: 1,
        deck_remaining: 39,
        cards: 4,
      });

      // Assert
      expect(useGameStore.getState().lastEvent).toMatchObject({ name: "card-drawn" });
    });

    it("applyUnoSaid registra el evento uno-said", () => {
      // Arrange
      seedStore();

      // Act
      useGameStore.getState().applyUnoSaid({ user_id: 2, user: "bob", message: "ok" });

      // Assert
      expect(useGameStore.getState().lastEvent).toMatchObject({ name: "uno-said" });
    });

    it("applyUnoChallenged registra el evento uno-challenged", () => {
      // Arrange
      seedStore();

      // Act
      useGameStore.getState().applyUnoChallenged({
        user_id: 1,
        user: "alice",
        message: "Challenge successful",
        challenged: 2,
        penalty_cards: 2,
        current_player: "bob",
        direction: 1,
        deck_remaining: 36,
        cards: 7,
      });

      // Assert
      expect(useGameStore.getState().lastEvent).toMatchObject({ name: "uno-challenged" });
    });
  });

  describe("applyUnoSaid / applyUnoChallenged", () => {
    it("marca unoCalled del jugador que dijo UNO", () => {
      // Arrange
      seedStore();

      // Act
      useGameStore.getState().applyUnoSaid({ user_id: 2, user: "bob", message: "UNO said successfully" });

      // Assert
      expect(useGameStore.getState().players.bob.unoCalled).toBe(true);
    });

    it("aplica la penalidad del desafio al desafiado", () => {
      // Arrange
      seedStore();

      // Act
      useGameStore.getState().applyUnoChallenged({
        user_id: 1,
        user: "alice",
        message: "Challenge successful",
        challenged: 2,
        penalty_cards: 2,
        current_player: "bob",
        direction: 1,
        deck_remaining: 36,
        cards: 7,
      });

      // Assert
      const s = useGameStore.getState();
      expect(s.players.bob.cardCount).toBe(7);
      expect(s.deckRemaining).toBe(36);
    });
  });

  describe("unoCalled se resetea cuando la mano cambia (fix badge UNO pegado)", () => {
    it("applyCardPlayed apaga el badge del jugador que jugo", () => {
      // Arrange: bob dijo UNO y juega -> su mano cambia, el badge se apaga
      seedStore();
      useGameStore.getState().setPlayers({
        alice: { cardCount: 3, unoCalled: false },
        bob: { cardCount: 1, unoCalled: true },
      });

      // Act
      useGameStore.getState().applyCardPlayed({
        user_id: 2,
        user: "bob",
        card: { color: "red", value: "7" },
        message: "ok",
        current_player: "alice",
        direction: 1,
        deck_remaining: 39,
        cards: 0,
      });

      // Assert
      expect(useGameStore.getState().players.bob.unoCalled).toBe(false);
    });

    it("applyCardPlayed con penalidad apaga el badge del que roba (+2/+4)", () => {
      // Arrange: bob dijo UNO (1 carta) y recibe un +2 -> mano crece, badge off
      seedStore();
      useGameStore.getState().setUsernameById({ 1: "alice", 2: "bob" });
      useGameStore.getState().setPlayers({
        alice: { cardCount: 2, unoCalled: false },
        bob: { cardCount: 1, unoCalled: true },
      });

      // Act
      // Contrato backend: card_count = cartas de penalidad robadas (2 para
      // draw2); el store suma al conteo local (bob 1 + 2 = 3).
      useGameStore.getState().applyCardPlayed({
        user_id: 1,
        user: "alice",
        card: { color: "red", value: "draw2" },
        message: "ok",
        current_player: "alice",
        direction: 1,
        deck_remaining: 37,
        cards: 1,
        active_color: "red",
        penalty: { user_id: 2, card_count: 2 },
      });

      // Assert
      expect(useGameStore.getState().players.bob.cardCount).toBe(3);
      expect(useGameStore.getState().players.bob.unoCalled).toBe(false);
    });

    it("applyCardDrawn apaga el badge de quien roba", () => {
      // Arrange: bob dijo UNO y roba -> mano crece, badge off
      seedStore();
      useGameStore.getState().setPlayers({
        alice: { cardCount: 3, unoCalled: false },
        bob: { cardCount: 1, unoCalled: true },
      });

      // Act
      useGameStore.getState().applyCardDrawn({
        user_id: 2,
        user: "bob",
        message: "ok",
        current_player: "alice",
        direction: 1,
        deck_remaining: 38,
        cards: 2,
      });

      // Assert
      expect(useGameStore.getState().players.bob.unoCalled).toBe(false);
    });

    it("applyUnoChallenged apaga el badge del desafiado", () => {
      // Arrange
      seedStore();
      useGameStore.getState().setUsernameById({ 1: "alice", 2: "bob" });
      useGameStore.getState().setPlayers({
        alice: { cardCount: 4, unoCalled: false },
        bob: { cardCount: 1, unoCalled: true },
      });

      // Act
      useGameStore.getState().applyUnoChallenged({
        user_id: 1,
        user: "alice",
        message: "Challenge successful",
        challenged: 2,
        penalty_cards: 2,
        current_player: "bob",
        direction: 1,
        deck_remaining: 36,
        cards: 3,
      });

      // Assert
      expect(useGameStore.getState().players.bob.unoCalled).toBe(false);
    });

    it("applyHandUpdated apaga mi badge si recibi cartas por penalidad", () => {
      // Arrange: alice (yo) dijo UNO y recibe una penalidad -> 3 cartas, badge off
      seedStore();
      useGameStore.getState().setPlayers({
        alice: { cardCount: 1, unoCalled: true },
        bob: { cardCount: 5, unoCalled: false },
      });

      // Act
      useGameStore.getState().applyHandUpdated({
        game_id: 4,
        hand: [
          { color: "blue", value: "5" },
          { color: "yellow", value: "skip" },
          { color: "green", value: "2" },
        ],
      });

      // Assert
      expect(useGameStore.getState().myHand).toHaveLength(3);
      expect(useGameStore.getState().players.alice.unoCalled).toBe(false);
    });
  });

  describe("applyPlayerLeft (abandono)", () => {
    it("quita al jugador que abandono de la mesa", () => {
      // Arrange
      seedStore();

      // Act
      useGameStore.getState().applyPlayerLeft({
        user_id: 2,
        user: "bob",
        message: "User left the game successfully",
        current_player: "alice",
        direction: 1,
        deck_remaining: 36,
        cards: 5,
      });

      // Assert
      const s = useGameStore.getState();
      expect(s.players.bob).toBeUndefined();
      expect(s.usernameById[2]).toBeUndefined();
      expect(s.currentPlayer).toBe("alice");
    });

    it("con game_over marca al ultimo que quedo como ganador", () => {
      // Arrange
      seedStore();

      // Act: bob (2) abandona; alice (1) queda sola y gana
      useGameStore.getState().applyPlayerLeft({
        user_id: 2,
        user: "bob",
        message: "User left the game successfully",
        game_over: true,
        winner: 1,
        score: 5,
        current_player: "alice",
        direction: 1,
        deck_remaining: 36,
        cards: 3,
      });

      // Assert
      const s = useGameStore.getState();
      expect(s.status).toBe("finished");
      expect(s.winner).toBe("alice");
      expect(s.scores).toEqual({ alice: 5 });
    });

    it("registra el evento player-left (disparador de animaciones)", () => {
      // Arrange
      seedStore();

      // Act
      useGameStore.getState().applyPlayerLeft({
        user_id: 2,
        user: "bob",
        message: "User left the game successfully",
        current_player: "alice",
        direction: 1,
        deck_remaining: 36,
        cards: 5,
      });

      // Assert
      expect(useGameStore.getState().lastEvent).toMatchObject({ name: "player-left" });
    });
  });
});
