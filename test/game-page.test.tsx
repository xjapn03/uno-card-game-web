import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import * as gameStateApi from "../src/api/game-state.api";
import GamePage from "../src/pages/GamePage";
import { useAuthStore } from "../src/store/auth.store";
import { useGameStore } from "../src/store/game.store";
import { renderWithProviders } from "./test-utils";

const socketMock = vi.hoisted(() => {
  const listeners: Record<string, Array<(...args: unknown[]) => void>> = {};
  const socket = {
    emitted: [] as Array<[string, ...unknown[]]>,
    on: (event: string, fn: (...args: unknown[]) => void) => {
      (listeners[event] ??= []).push(fn);
      return socket;
    },
    off: () => socket,
    emit: (event: string, ...args: unknown[]) => {
      socket.emitted.push([event, ...args]);
      return socket;
    },
    connect: () => {
      (listeners["connect"] ?? []).forEach((fn) => fn());
      return socket;
    },
    disconnect: () => socket,
  };
  const reset = () => {
    socket.emitted.length = 0;
    Object.keys(listeners).forEach((key) => delete listeners[key]);
  };
  return { socket, reset };
});

vi.mock("../src/sockets/socket", () => ({
  getSocket: () => socketMock.socket,
  connectSocket: vi.fn(() => socketMock.socket.connect()),
  disconnectSocket: vi.fn(),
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

const stateResponse = {
  game_id: 4,
  state: "active",
  current_player: "alice",
  direction: 1,
  players: {
    alice: { cards: 7, uno_called: true },
    bob: { cards: 7, uno_called: false },
  },
  top_card: { color: "red", value: "9" },
  deck_remaining: 50,
  turn_history: [],
  winner: null,
  scores: null,
};

describe("GamePage (minima, validacion del pipeline)", () => {
  beforeEach(() => {
    socketMock.reset();
    vi.clearAllMocks();
    useGameStore.getState().reset();
    useAuthStore.getState().setSession("token", { username: "alice", email: "a@b.c" });
    vi.mocked(gameStateApi.getGameState).mockResolvedValue({ data: stateResponse } as never);
    vi.mocked(gameStateApi.getHand).mockResolvedValue({
      data: { game_id: 4, user_id: 1, count: 7, hand: [{ color: "red", value: "3" }] },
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
  });

  it("conecta, hidrata y muestra el estado de la partida", async () => {
    // Act
    renderWithProviders(
      <Routes>
        <Route path="/games/:id/table" element={<GamePage />} />
      </Routes>,
      "/games/4/table"
    );

    // Assert
    expect(await screen.findByText("Conectado")).toBeInTheDocument();
    expect(screen.getByTestId("game-status")).toHaveTextContent("active");
    expect(screen.getByTestId("deck-remaining")).toHaveTextContent("50");
    expect(screen.getByTestId("top-card")).toHaveTextContent("red 9");
    expect(screen.getByTestId("my-hand-size")).toHaveTextContent("1");
    expect(screen.getByTestId("card-count-alice")).toHaveTextContent("7 cartas");
    expect(screen.getByText("UNO")).toBeInTheDocument();
    expect(socketMock.socket.emitted).toContainEqual(["join", "4"]);
  });
});
