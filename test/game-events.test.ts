import { beforeEach, describe, expect, it } from "vitest";
import {
  applyPlayerJoined,
  applyPlayerLeft,
  applyUnoChallenged,
  applyUnoSaid,
  onSocketError,
} from "../src/sockets/game-events";
import { useGameStore } from "../src/store/game.store";
import { useToastStore } from "../src/store/toast.store";

describe("game-events · adaptadores al store", () => {
  beforeEach(() => {
    useGameStore.getState().reset();
    useToastStore.getState().clearToasts();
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

  it("uno-said marca unoCalled del jugador y muestra un toast", () => {
    // Arrange
    useGameStore.getState().setMyIdentity(1, "alice");
    useGameStore.getState().setPlayers({ bob: { cardCount: 1, unoCalled: false } });

    // Act
    applyUnoSaid({ user_id: 2, user: "bob", message: "UNO said successfully" });

    // Assert
    expect(useGameStore.getState().players.bob.unoCalled).toBe(true);
    const toasts = useToastStore.getState().toasts;
    expect(toasts.some((t) => t.message === "bob dijo UNO!")).toBe(true);
  });

  it("uno-said muestra un toast distinto cuando soy yo quien lo dice", () => {
    // Arrange
    useGameStore.getState().setMyIdentity(1, "alice");
    useGameStore.getState().setPlayers({ alice: { cardCount: 1, unoCalled: false } });

    // Act
    applyUnoSaid({ user_id: 1, user: "alice", message: "UNO said successfully" });

    // Assert
    const toasts = useToastStore.getState().toasts;
    expect(toasts.some((t) => t.message === "Dijiste UNO!")).toBe(true);
  });

  it("uno-challenged aplica la penalidad al desafiado y muestra un toast informativo", () => {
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
    expect(s.players.bob.unoCalled).toBe(false);
    expect(s.deckRemaining).toBe(36);
    const toasts = useToastStore.getState().toasts;
    expect(toasts.some((t) => t.message === "alice desafio a bob por no decir UNO.")).toBe(true);
  });

  it("uno-challenged avisa al desafiado que roba cartas", () => {
    // Arrange: alice es la desafiada (challenged 1 = myUserId)
    useGameStore.getState().setMyIdentity(1, "alice");
    useGameStore.getState().setUsernameById({ 1: "alice", 2: "bob" });

    // Act
    applyUnoChallenged({
      user_id: 2,
      user: "bob",
      message: "Challenge successful",
      challenged: 1,
      penalty_cards: 2,
      current_player: "bob",
      direction: 1,
      deck_remaining: 36,
      cards: 3,
    });

    // Assert
    const toasts = useToastStore.getState().toasts;
    expect(
      toasts.some((t) => t.type === "error" && t.message.includes("Te desafiaron por no decir UNO"))
    ).toBe(true);
  });

  it("player-left quita al jugador de la mesa y avisa con un toast", () => {
    // Arrange
    useGameStore.getState().setMyIdentity(1, "alice");
    useGameStore.getState().setUsernameById({ 1: "alice", 2: "bob" });
    useGameStore.getState().setPlayers({
      alice: { cardCount: 3, unoCalled: false },
      bob: { cardCount: 4, unoCalled: false },
    });

    // Act
    applyPlayerLeft({
      user_id: 2,
      user: "bob",
      message: "User left the game successfully",
      current_player: "alice",
      direction: 1,
      deck_remaining: 36,
      cards: 3,
    });

    // Assert
    const s = useGameStore.getState();
    expect(s.players.bob).toBeUndefined();
    expect(s.usernameById[2]).toBeUndefined();
    const toasts = useToastStore.getState().toasts;
    expect(toasts.some((t) => t.message === "bob abandono la partida.")).toBe(true);
  });

  it("player-left con game_over y sin ganador marca el fin de partida (H31)", () => {
    // Arrange
    useGameStore.getState().setMyIdentity(2, "bob");
    useGameStore.getState().setUsernameById({ 1: "alice", 2: "bob" });

    // Act: alice (1) abandona; bob (2) queda solo. H31 revisado: el backend
    // termina la partida SIN ganador (un abandono no es una victoria, no hay
    // manos rivales que sumar) — el payload no trae winner ni score.
    applyPlayerLeft({
      user_id: 1,
      user: "alice",
      message: "User left the game successfully",
      game_over: true,
      current_player: null,
      direction: 1,
      deck_remaining: 36,
      cards: 2,
    });

    // Assert
    const s = useGameStore.getState();
    expect(s.status).toBe("finished");
    expect(s.winner).toBeNull();
    expect(s.scores).toBeNull();
    const toasts = useToastStore.getState().toasts;
    expect(toasts.some((t) => t.message === "alice abandono la partida.")).toBe(true);
    expect(toasts.some((t) => t.message.includes("gano la partida"))).toBe(false);
  });

  it("onSocketError agrega un toast con el error del backend", () => {
    // Arrange
    useToastStore.getState().clearToasts();

    // Act
    onSocketError({ statusCode: 403, errors: ["No es tu turno."] });

    // Assert
    const toasts = useToastStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0].type).toBe("error");
    expect(toasts[0].message).toBe("No es tu turno.");
  });
});
