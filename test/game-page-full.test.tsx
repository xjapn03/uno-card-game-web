import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import * as gameStateApi from "../src/api/game-state.api";
import type { GameState } from "../src/types";
import GamePage from "../src/pages/GamePage";
import { useGameStore } from "../src/store/game.store";
import { useAuthStore } from "../src/store/auth.store";
import { useToastStore } from "../src/store/toast.store";
import { renderWithProviders } from "./test-utils";

const socketMock = vi.hoisted(() => {
  const listeners: Record<string, Array<(...args: unknown[]) => void>> = {};
  // H37: resultado del ACK que "devuelve el servidor" (configurable por test).
  const ackResult: { success: boolean; statusCode?: number; errors?: string[] } = { success: true };
  const socket = {
    emitted: [] as Array<[string, ...unknown[]]>,
    on: (event: string, fn: (...args: unknown[]) => void) => {
      (listeners[event] ??= []).push(fn);
      return socket;
    },
    off: () => socket,
    emit: (event: string, ...args: unknown[]) => {
      socket.emitted.push([event, ...args]);
      // Simula el servidor: si el emisor paso un callback ACK, se invoca.
      const maybeAck = args[args.length - 1];
      if (typeof maybeAck === "function") {
        (maybeAck as (...a: unknown[]) => void)({ ...ackResult });
      }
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
    ackResult.success = true;
    ackResult.statusCode = undefined;
    ackResult.errors = undefined;
  };
  return { socket, reset, ackResult };
});

vi.mock("../src/sockets/socket", () => ({
  getSocket: () => socketMock.socket,
  connectSocket: vi.fn(() => socketMock.socket.connect()),
  resetSocket: vi.fn(),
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

const stateResponse: GameState = {
  game_id: 4,
  state: "active",
  current_player: "alice",
  direction: 1,
  players: {
    alice: { cards: 3, uno_called: false },
    bob: { cards: 4, uno_called: false },
  },
  top_card: { color: "red", value: "7" },
  active_color: null,
  deck_remaining: 40,
  turn_history: [],
  winner: null,
  scores: null,
};

const renderTable = () =>
  renderWithProviders(
    <Routes>
      <Route path="/games/:id/table" element={<GamePage />} />
      <Route path="/" element={<p>lobby</p>} />
    </Routes>,
    "/games/4/table"
  );

const mockHydration = ({ hand, state = stateResponse, winner }: { hand: unknown[]; state?: typeof stateResponse; winner?: boolean }) => {
  vi.mocked(gameStateApi.getGameState).mockResolvedValue({
    data: winner
      ? { ...state, state: "finished", winner: "bob", scores: { alice: 40, bob: 120 } }
      : state,
  } as never);
  vi.mocked(gameStateApi.getHand).mockResolvedValue({
    data: { game_id: 4, user_id: 1, count: hand.length, hand },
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
};

describe("GamePage (mesa completa)", () => {
  beforeEach(() => {
    socketMock.reset();
    vi.clearAllMocks();
    useGameStore.getState().reset();
    useAuthStore.getState().setSession("token", { username: "alice", email: "a@b.c" });
  });

  afterEach(() => {
    // Restaura spies de window (p. ej. window.confirm) entre tests.
    vi.restoreAllMocks();
  });

  it("hidrata y muestra mano, mazo, descarte y oponentes", async () => {
    // Arrange
    mockHydration({ hand: [{ color: "red", value: "9" }] });

    // Act
    renderTable();

    // Assert
    expect(await screen.findByTestId("card-red-9")).toBeInTheDocument();
    expect(screen.getByTestId("deck-count")).toHaveTextContent("40");
    expect(screen.getByTestId("card-red-7")).toBeInTheDocument();
    expect(screen.getByTestId("seat-bob")).toBeInTheDocument();
  });

  it("si /state falla muestra error con reintento, no un Spinner infinito (H38)", async () => {
    // Arrange: fallo de red en la carga inicial de /state.
    const user = userEvent.setup();
    vi.mocked(gameStateApi.getGameState)
      .mockRejectedValueOnce(new Error("Network Error"))
      .mockResolvedValueOnce({ data: stateResponse } as never);
    vi.mocked(gameStateApi.getHand).mockResolvedValue({
      data: { game_id: 4, user_id: 1, count: 1, hand: [{ color: "red", value: "9" }] },
    } as never);
    vi.mocked(gameStateApi.getPlayers).mockResolvedValue({
      data: { game_id: 4, players: [{ user_id: 1, user: "alice", is_ready: true }] },
    } as never);

    // Act
    renderTable();

    // Assert: error explicito con boton de reintento
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /no se pudo cargar la partida/i
    );

    // Al reintentar, /state carga y la mesa se hidrata.
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByTestId("card-red-9")).toBeInTheDocument();
    expect(gameStateApi.getGameState).toHaveBeenCalledTimes(2);
  });

  it("indica 'Tu turno' cuando es mi turno", async () => {
    // Arrange
    mockHydration({ hand: [{ color: "red", value: "9" }] });

    // Act
    renderTable();

    // Assert
    expect(await screen.findByTestId("turn-indicator")).toHaveTextContent("Tu turno");
  });

  it("actualiza el indicador de turno cuando llega un card-played de socket", async () => {
    // Arrange
    mockHydration({ hand: [{ color: "red", value: "9" }] });
    renderTable();
    await screen.findByTestId("turn-indicator");

    // Act
    act(() =>
      useGameStore.getState().applyCardPlayed({
        user_id: 2,
        user: "bob",
        card: { color: "green", value: "4" },
        message: "ok",
        current_player: "bob",
        direction: 1,
        deck_remaining: 86,
        cards: 6,
      })
    );

    // Assert
    expect(screen.getByTestId("turn-indicator")).toHaveTextContent("Turno de bob");
  });

  it("selecciona la carta al primer toque y la juega al confirmar", async () => {
    // Arrange
    const user = userEvent.setup();
    mockHydration({ hand: [{ color: "red", value: "9" }] });

    // Act
    renderTable();
    const card = await screen.findByTestId("card-red-9");
    await user.click(card);

    // Assert: primer toque selecciona (no emite play-card) y muestra Jugar.
    const playEvents = socketMock.socket.emitted.filter(([event]) => event === "play-card");
    expect(playEvents).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Jugar" })).toBeInTheDocument();

    // Act: confirmar
    await user.click(screen.getByRole("button", { name: "Jugar" }));

    // Assert
    await waitFor(() =>
      expect(socketMock.socket.emitted).toContainEqual([
        "play-card",
        { gameId: "4", card: { color: "red", value: "9" } },
        expect.any(Function), // H37: callback ACK
      ])
    );
  });

  it("si el ACK de la jugada falla, la carta sigue en la mano y se avisa (H37)", async () => {
    // Arrange: el servidor rechaza la jugada ("No es tu turno.").
    const user = userEvent.setup();
    socketMock.ackResult.success = false;
    socketMock.ackResult.statusCode = 400;
    socketMock.ackResult.errors = ["No es tu turno."];
    mockHydration({ hand: [{ color: "red", value: "9" }] });

    // Act
    renderTable();
    await screen.findByTestId("card-red-9");
    await user.click(screen.getByTestId("card-red-9"));
    await user.click(screen.getByRole("button", { name: "Jugar" }));

    // Assert: la carta NO desaparece de la mano (el store no cambio) y el
    // error del ACK se muestra en un toast.
    await waitFor(() =>
      expect(useToastStore.getState().toasts[0]?.message).toBe("No es tu turno.")
    );
    expect(screen.getByTestId("card-red-9")).toBeInTheDocument();
  });

  it("jugar el comodin abre el selector de color y emite la wild real", async () => {
    // Arrange
    const user = userEvent.setup();
    mockHydration({ hand: [{ color: "wild", value: "wild" }] });

    // Act
    renderTable();
    await screen.findByTestId("card-wild-wild");
    await user.click(screen.getByTestId("card-wild-wild"));
    expect(await screen.findByText("Elige un color")).toBeInTheDocument();
    await user.click(screen.getByTestId("color-yellow"));

    // Assert
    await waitFor(() =>
      expect(socketMock.socket.emitted).toContainEqual([
        "play-card",
        { gameId: "4", card: { color: "wild", value: "wild" }, chosenColor: "yellow" },
        expect.any(Function), // H37: callback ACK
      ])
    );
    expect(useGameStore.getState().activeColor).toBe("yellow");
  });

  it("si el servidor rechaza el comodin, el color activo vuelve al anterior (el resaltado no miente)", async () => {
    // Arrange: comodin del rival en la pila (color activo verde), mi turno,
    // mano con comodin + carta roja + carta verde. El ACK falla.
    const user = userEvent.setup();
    mockHydration({
      hand: [
        { color: "wild", value: "wild4" },
        { color: "red", value: "9" },
        { color: "green", value: "5" },
      ],
      state: {
        ...stateResponse,
        top_card: { color: "wild", value: "wild" },
        active_color: "green",
      },
    });
    socketMock.ackResult.success = false;
    socketMock.ackResult.errors = ["La carta no se puede jugar sobre la carta actual."];

    // Act: abrir el selector del comodin y elegir amarillo (jugada rechazada).
    renderTable();
    await screen.findByTestId("card-wild-wild4");
    await user.click(screen.getByTestId("card-wild-wild4"));
    await user.click(await screen.findByTestId("color-yellow"));

    // Assert: el color activo se RESTAURA a verde (el del servidor), la carta
    // sigue en la mano y el resaltado vuelve a la verdad: verde + comodin
    // jugables, la roja NO (sin ring y deshabilitada).
    await waitFor(() =>
      expect(useToastStore.getState().toasts.at(-1)?.message).toBe(
        "La carta no se puede jugar sobre la carta actual."
      )
    );
    expect(useGameStore.getState().activeColor).toBe("green");
    expect(screen.getByTestId("card-wild-wild4")).toBeInTheDocument();
    expect(screen.getByTestId("card-red-9").className).not.toContain("ring-2 ring-white");
    expect(screen.getByTestId("card-red-9")).toBeDisabled();
    expect(screen.getByTestId("card-green-5").className).toContain("ring-2 ring-white");
  });

  it("roba del mazo cuando no hay jugables", async () => {
    // Arrange
    const user = userEvent.setup();
    mockHydration({ hand: [{ color: "blue", value: "3" }] });

    // Act
    renderTable();
    await screen.findByTestId("deck-back");
    await user.click(screen.getByTestId("deck-back"));

    // Assert
    await waitFor(() =>
      expect(socketMock.socket.emitted).toContainEqual(["draw-card", "4", expect.any(Function)])
    );
  });

  it("muestra el boton UNO con 1 carta y emite say-uno", async () => {
    // Arrange
    const user = userEvent.setup();
    mockHydration({ hand: [{ color: "red", value: "9" }] });

    // Act
    renderTable();
    await screen.findByTestId("card-red-9");
    await user.click(screen.getByRole("button", { name: "UNO!" }));

    // Assert
    await waitFor(() => expect(socketMock.socket.emitted).toContainEqual(["say-uno", "4"]));
  });

  it("muestra el boton Desafiar sobre un rival con 1 carta y emite challenge-uno", async () => {
    // Arrange
    const user = userEvent.setup();
    const state = {
      ...stateResponse,
      players: {
        alice: { cards: 3, uno_called: false },
        bob: { cards: 1, uno_called: false },
      },
    };
    mockHydration({ hand: [{ color: "red", value: "9" }], state });

    // Act
    renderTable();
    const challenge = await screen.findByRole("button", { name: "Desafiar" });
    await user.click(challenge);

    // Assert
    await waitFor(() =>
      expect(socketMock.socket.emitted).toContainEqual([
        "challenge-uno",
        { gameId: "4", challengedUserId: 2 },
      ])
    );
  });

  it("abre el panel de historial con los movimientos", async () => {
    // Arrange
    const user = userEvent.setup();
    mockHydration({ hand: [{ color: "red", value: "9" }] });
    renderTable();
    await screen.findByTestId("player-hand");

    // Act: se registra una jugada y se abre el panel
    act(() =>
      useGameStore.getState().applyCardPlayed({
        user_id: 2,
        user: "bob",
        card: { color: "green", value: "4" },
        message: "ok",
        current_player: "bob",
        direction: 1,
        deck_remaining: 86,
        cards: 6,
      })
    );
    await user.click(screen.getByRole("button", { name: "Historial" }));

    // Assert
    expect(screen.getByTestId("history-panel")).toBeInTheDocument();
    expect(screen.getByText("bob jugo un 4 verde")).toBeInTheDocument();

    // Act: se cierra
    await user.click(screen.getByRole("button", { name: "Cerrar historial" }));
    expect(screen.queryByTestId("history-panel")).not.toBeInTheDocument();
  });

  it("muestra el modal de fin de partida con ganador y vuelve al lobby", async () => {    // Arrange
    const user = userEvent.setup();
    mockHydration({ hand: [{ color: "red", value: "9" }], winner: true });

    // Act
    renderTable();

    // Assert
    expect(await screen.findByText(/Gano bob/)).toBeInTheDocument();
    expect(screen.getByTestId("score-bob")).toHaveTextContent("120");

    // Act: volver al lobby
    await user.click(screen.getByRole("button", { name: "Volver al lobby" }));

    // Assert
    expect(await screen.findByText("lobby")).toBeInTheDocument();
  });

  it("Abandonar emite leave y vuelve al lobby (menu principal)", async () => {
    // Arrange: confirmacion con modal propio (H36), sin window.confirm.
    const user = userEvent.setup();
    mockHydration({ hand: [{ color: "red", value: "9" }] });

    // Act
    renderTable();
    await screen.findByTestId("card-red-9");
    await user.click(screen.getByRole("button", { name: "Abandonar" }));
    await user.click(screen.getByRole("button", { name: "Sí, abandonar" }));

    // Assert: emite leave con gameId + ACK y navega al lobby tras el ACK.
    const leaveCall = socketMock.socket.emitted.find(([event]) => event === "leave");
    expect(leaveCall).toBeDefined();
    expect(leaveCall?.[1]).toBe("4");
    expect(typeof leaveCall?.[2]).toBe("function");
    expect(await screen.findByText("lobby")).toBeInTheDocument();
  });
});
