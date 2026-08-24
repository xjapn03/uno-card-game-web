import { describe, expect, it, beforeEach } from "vitest";
import { useGameStore } from "../src/store/game.store";

describe("game.store", () => {
  beforeEach(() => {
    useGameStore.getState().reset();
  });

  it("parte con un estado vacio y direccion horaria", () => {
    // Assert
    const state = useGameStore.getState();
    expect(state.direction).toBe(1);
    expect(state.topCard).toBeNull();
    expect(state.myHand).toEqual([]);
    expect(state.players).toEqual({});
    expect(state.gameId).toBeNull();
  });

  it("hidrata los campos base del estado de partida", () => {
    // Arrange
    const store = useGameStore.getState();

    // Act
    store.setGameId(2);
    store.setStatus("active");
    store.setTopCard({ color: "red", value: "5" });
    store.setDeckRemaining(40);
    store.setPlayers({ alice: { cardCount: 3, unoCalled: false } });
    store.setMyIdentity(1, "alice");

    // Assert
    const state = useGameStore.getState();
    expect(state.gameId).toBe(2);
    expect(state.status).toBe("active");
    expect(state.topCard).toEqual({ color: "red", value: "5" });
    expect(state.deckRemaining).toBe(40);
    expect(state.players.alice).toEqual({ cardCount: 3, unoCalled: false });
    expect(state.myUserId).toBe(1);
    expect(state.myUsername).toBe("alice");
  });

  it("reset restaura el estado inicial", () => {
    // Arrange
    useGameStore.getState().setStatus("active");
    useGameStore.getState().setMyHand([{ color: "blue", value: "skip" }]);

    // Act
    useGameStore.getState().reset();

    // Assert
    const state = useGameStore.getState();
    expect(state.status).toBeNull();
    expect(state.myHand).toEqual([]);
  });
});
