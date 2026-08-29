import { beforeEach, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/react";
import * as gamesApi from "../src/api/games.api";
import * as gameStateApi from "../src/api/game-state.api";
import {
  useDealCards,
  useLeaveGame,
  usePlayers,
  useSetReady,
  useSetUnready,
  useStartGame,
} from "../src/hooks/useWaitingRoom";
import { renderHookWithProviders } from "./hooks-utils";

vi.mock("../src/api/games.api", () => ({
  listGames: vi.fn(),
  getGame: vi.fn(),
  createGame: vi.fn(),
  joinGame: vi.fn(),
  setPlayerReady: vi.fn(),
  setPlayerUnready: vi.fn(),
  startGame: vi.fn(),
  leaveGame: vi.fn(),
  dealCards: vi.fn(),
}));

vi.mock("../src/api/game-state.api", () => ({
  getGameState: vi.fn(),
  getPlayers: vi.fn(),
  getCurrentPlayer: vi.fn(),
  getTopCard: vi.fn(),
  getScores: vi.fn(),
  getHand: vi.fn(),
  getHistory: vi.fn(),
}));

describe("useWaitingRoom", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("carga el roster de jugadores", async () => {
    // Arrange
    const players = [
      { user_id: 1, user: "alice", is_ready: false },
      { user_id: 2, user: "bob", is_ready: true },
    ];
    vi.mocked(gameStateApi.getPlayers).mockResolvedValue({
      data: { game_id: 4, players },
    } as never);

    // Act
    const { result } = renderHookWithProviders(() => usePlayers(4));

    // Assert
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.players).toEqual(players);
  });

  it("marca listo llamando a ready", async () => {
    // Arrange
    vi.mocked(gamesApi.setPlayerReady).mockResolvedValue({
      data: { message: "Player ready" },
    } as never);

    // Act
    const { result } = renderHookWithProviders(() => useSetReady(4));
    result.current.mutate();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    // Assert
    expect(gamesApi.setPlayerReady).toHaveBeenCalledWith(4);
  });

  it("quita el listo llamando a unready (H35)", async () => {
    // Arrange
    vi.mocked(gamesApi.setPlayerUnready).mockResolvedValue({
      data: { message: "Player not ready" },
    } as never);

    // Act
    const { result } = renderHookWithProviders(() => useSetUnready(4));
    result.current.mutate();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    // Assert
    expect(gamesApi.setPlayerUnready).toHaveBeenCalledWith(4);
  });

  it("inicia el juego llamando a start", async () => {
    // Arrange
    vi.mocked(gamesApi.startGame).mockResolvedValue({
      data: { message: "Game started successfully" },
    } as never);

    // Act
    const { result } = renderHookWithProviders(() => useStartGame(4));
    result.current.mutate();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    // Assert
    expect(gamesApi.startGame).toHaveBeenCalledWith(4);
  });

  it("abandona el juego llamando a leave", async () => {
    // Arrange
    vi.mocked(gamesApi.leaveGame).mockResolvedValue({
      data: { message: "User left the game successfully" },
    } as never);

    // Act
    const { result } = renderHookWithProviders(() => useLeaveGame(4));
    result.current.mutate();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    // Assert
    expect(gamesApi.leaveGame).toHaveBeenCalledWith(4);
  });

  it("reparte cartas llamando a deal", async () => {
    // Arrange
    vi.mocked(gamesApi.dealCards).mockResolvedValue({
      data: { message: "Cards dealt successfully", players_dealt: 2, cards_per_player: 7 },
    } as never);

    // Act
    const { result } = renderHookWithProviders(() => useDealCards(4));
    result.current.mutate();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    // Assert
    expect(gamesApi.dealCards).toHaveBeenCalledWith(4);
  });
});
