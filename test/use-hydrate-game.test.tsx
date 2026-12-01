import { beforeEach, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/react";
import * as gameStateApi from "../src/api/game-state.api";
import { useHydrateGame } from "../src/hooks/useGameState";
import { useAuthStore } from "../src/store/auth.store";
import { useGameStore } from "../src/store/game.store";
import { renderHookWithProviders } from "./hooks-utils";

vi.mock("../src/api/game-state.api", () => ({
  getGameState: vi.fn(),
  getPlayers: vi.fn(),
  getCurrentPlayer: vi.fn(),
  getTopCard: vi.fn(),
  getScores: vi.fn(),
  getHand: vi.fn(),
  getHistory: vi.fn(),
}));

const stateResponse = {
  game_id: 4,
  state: "active",
  current_player: "alice",
  direction: 1,
  players: {
    alice: { cards: 7, uno_called: false },
    bob: { cards: 7, uno_called: false },
  },
  top_card: { color: "red", value: "9" },
  deck_remaining: 50,
  turn_history: [],
  winner: null,
  scores: null,
};

describe("useHydrateGame", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useGameStore.getState().reset();
    useAuthStore.getState().setSession("token", { username: "alice", email: "a@b.c" });
  });

  it("hidrata el store con /state, /hand y el roster", async () => {
    // Arrange
    vi.mocked(gameStateApi.getGameState).mockResolvedValue({ data: stateResponse } as never);
    vi.mocked(gameStateApi.getHand).mockResolvedValue({
      data: {
        game_id: 4,
        user_id: 1,
        count: 7,
        hand: [
          { color: "red", value: "3" },
          { color: "blue", value: "5" },
        ],
      },
    } as never);
    vi.mocked(gameStateApi.getPlayers).mockResolvedValue({
      data: {
        game_id: 4,
        players: [
          { user_id: 1, user: "alice", is_ready: true },
          { user_id: 2, user: "bob", is_ready: true },
        ],
      },
    } as never);

    // Act
    renderHookWithProviders(() => useHydrateGame(4));

    // Assert
    await waitFor(() => {
      const s = useGameStore.getState();
      expect(s.status).toBe("active");
      expect(s.currentPlayer).toBe("alice");
      expect(s.topCard).toEqual({ color: "red", value: "9" });
      expect(s.players.alice).toEqual({ cardCount: 7, unoCalled: false });
      expect(s.myHand).toHaveLength(2);
      expect(s.myUserId).toBe(1);
      expect(s.myUsername).toBe("alice");
      expect(s.usernameById).toEqual({ 1: "alice", 2: "bob" });
    });
  });

  it("al cambiar de partida reinicia el store y hidrata la nueva (sin cache cruzada)", async () => {
    // Arrange: el store tiene la partida 4 FINALIZADA (historial largo).
    useGameStore.getState().setGameId(4);
    useGameStore.getState().setStatus("finished");
    useGameStore.getState().setTurnHistory([
      { type: "play", userId: 1, card: { color: "red", value: "3" }, at: "" },
      { type: "play", userId: 2, card: { color: "blue", value: "5" }, at: "" },
    ]);
    useGameStore.getState().setMyHand([{ color: "yellow", value: "1" }]);

    const nueva = { ...stateResponse, game_id: 9, current_player: "bob", top_card: { color: "green", value: "2" } };
    vi.mocked(gameStateApi.getGameState).mockResolvedValue({ data: nueva } as never);
    vi.mocked(gameStateApi.getHand).mockResolvedValue({
      data: { game_id: 9, user_id: 1, count: 7, hand: [{ color: "red", value: "3" }] },
    } as never);
    vi.mocked(gameStateApi.getPlayers).mockResolvedValue({
      data: {
        game_id: 9,
        players: [
          { user_id: 1, user: "alice", is_ready: true },
          { user_id: 2, user: "bob", is_ready: true },
        ],
      },
    } as never);

    // Act: entrar a la partida 9
    renderHookWithProviders(() => useHydrateGame(9));

    // Assert: la partida nueva SIEMPRE hidrata (guard no la bloquea aunque el
    // historial de la anterior sea mayor) y se resetea lo viejo.
    await waitFor(() => {
      const s = useGameStore.getState();
      expect(s.gameId).toBe(9);
      expect(s.status).toBe("active");
      expect(s.currentPlayer).toBe("bob");
      expect(s.topCard).toEqual({ color: "green", value: "2" });
      expect(s.myHand).toEqual([{ color: "red", value: "3" }]);
    });
  });
});
