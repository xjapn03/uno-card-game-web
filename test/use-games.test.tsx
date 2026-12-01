import { beforeEach, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/react";
import * as gamesApi from "../src/api/games.api";
import { useCreateGame, useGames, useJoinGame } from "../src/hooks/useGames";
import { renderHookWithProviders } from "./hooks-utils";

vi.mock("../src/api/games.api", () => ({
  listGames: vi.fn(),
  getGame: vi.fn(),
  createGame: vi.fn(),
  joinGame: vi.fn(),
  setPlayerReady: vi.fn(),
  startGame: vi.fn(),
  leaveGame: vi.fn(),
  dealCards: vi.fn(),
}));

describe("useGames", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("carga la lista de juegos", async () => {
    // Arrange
    const games = [{ id: 1, title: "Partida", status: "waiting", maxPlayers: 4 }];
    vi.mocked(gamesApi.listGames).mockResolvedValue({ data: games } as never);

    // Act
    const { result } = renderHookWithProviders(() => useGames());

    // Assert
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(games);
  });

  it("crea un juego y devuelve game_id", async () => {
    // Arrange
    vi.mocked(gamesApi.createGame).mockResolvedValue({
      data: { message: "Game created successfully", game_id: 5 },
    } as never);

    // Act
    const { result } = renderHookWithProviders(() => useCreateGame());
    result.current.mutate({ title: "Partida", maxPlayers: 4 });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    // Assert
    expect(gamesApi.createGame).toHaveBeenCalledWith({ title: "Partida", maxPlayers: 4 });
    expect(result.current.data?.game_id).toBe(5);
  });

  it("se une a un juego llamando a join", async () => {
    // Arrange
    vi.mocked(gamesApi.joinGame).mockResolvedValue({
      data: { message: "User joined the game successfully" },
    } as never);

    // Act
    const { result } = renderHookWithProviders(() => useJoinGame(9));
    result.current.mutate();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    // Assert
    expect(gamesApi.joinGame).toHaveBeenCalledWith(9);
  });
});
