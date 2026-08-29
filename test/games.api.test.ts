import { beforeEach, describe, expect, it, vi } from "vitest";
import { http } from "../src/api/http";
import {
  createGame,
  dealCards,
  getGame,
  joinGame,
  leaveGame,
  listGames,
  setPlayerReady,
  setPlayerUnready,
  startGame,
} from "../src/api/games.api";

vi.mock("../src/api/http", () => ({
  http: { get: vi.fn(), post: vi.fn() },
  toApiError: vi.fn(),
}));

describe("games.api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("listGames hace GET a /games", () => {
    // Act
    listGames();

    // Assert
    expect(http.get).toHaveBeenCalledWith("/games");
  });

  it("getGame hace GET a /games/:id", () => {
    // Act
    getGame(7);

    // Assert
    expect(http.get).toHaveBeenCalledWith("/games/7");
  });

  it("createGame hace POST a /games con title y maxPlayers", () => {
    // Arrange
    const data = { title: "Partida", maxPlayers: 4 };

    // Act
    createGame(data);

    // Assert
    expect(http.post).toHaveBeenCalledWith("/games", data);
  });

  it("joinGame hace POST a /games/:id/join", () => {
    // Act
    joinGame(7);

    // Assert
    expect(http.post).toHaveBeenCalledWith("/games/7/join");
  });

  it("setPlayerReady hace POST a /games/:id/ready", () => {
    // Act
    setPlayerReady(7);

    // Assert
    expect(http.post).toHaveBeenCalledWith("/games/7/ready");
  });

  it("setPlayerUnready hace POST a /games/:id/unready (H35)", () => {
    // Act
    setPlayerUnready(7);

    // Assert
    expect(http.post).toHaveBeenCalledWith("/games/7/unready");
  });

  it("startGame hace POST a /games/:id/start", () => {
    // Act
    startGame(7);

    // Assert
    expect(http.post).toHaveBeenCalledWith("/games/7/start");
  });

  it("leaveGame hace POST a /games/:id/leave", () => {
    // Act
    leaveGame(7);

    // Assert
    expect(http.post).toHaveBeenCalledWith("/games/7/leave");
  });

  it("dealCards hace POST a /games/:id/deal con las opciones", () => {
    // Act
    dealCards(7, { cardsPerPlayer: 5 });

    // Assert
    expect(http.post).toHaveBeenCalledWith("/games/7/deal", { cardsPerPlayer: 5 });
  });

  it("dealCards sin opciones envia body vacio", () => {
    // Act
    dealCards(7);

    // Assert
    expect(http.post).toHaveBeenCalledWith("/games/7/deal", {});
  });
});
