import { beforeEach, describe, expect, it } from "vitest";
import {
  applyPlayerJoined,
  applyUnoChallenged,
  applyUnoSaid,
  onSocketError,
} from "../src/sockets/game-events";
import { useGameStore } from "../src/store/game.store";

describe("game-events · adaptadores al store", () => {
  beforeEach(() => {
    useGameStore.getState().reset();
  });

  it("player-joined agrega al roster y a usernameById", () => {
    // Arrange
    useGameStore.getState().setMyIdentity(1, "alice");

    // Act
    applyPlayerJoined({ user_id: 2, user: "bob" });

    // Assert
    const s = useGameStore.getState();
    expect(s.usernameById[2]).toBe("bob");
    expect(s.players.bob).toEqual({ cardCount: 0, unoCalled: false });
  });

  it("uno-said marca unoCalled del jugador", () => {
    // Arrange
    useGameStore.getState().setPlayers({ bob: { cardCount: 1, unoCalled: false } });

    // Act
    applyUnoSaid({ user_id: 2, user: "bob", message: "UNO said successfully" });

    // Assert
    expect(useGameStore.getState().players.bob.unoCalled).toBe(true);
  });

  it("uno-challenged aplica la penalidad al desafiado", () => {
    // Arrange
    useGameStore.getState().setUsernameById({ 1: "alice", 2: "bob" });
    useGameStore.getState().setPlayers({
      alice: { cardCount: 4, unoCalled: false },
      bob: { cardCount: 1, unoCalled: false },
    });

    // Act
    applyUnoChallenged({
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
    const s = useGameStore.getState();
    expect(s.players.bob.cardCount).toBe(3);
    expect(s.deckRemaining).toBe(36);
  });

  it("onSocketError no revierte nada aun (stub del feature de toasts)", () => {
    // Act (no debe lanzar)
    expect(() =>
      onSocketError({ statusCode: 403, errors: ["No es tu turno."] })
    ).not.toThrow();
  });
});
