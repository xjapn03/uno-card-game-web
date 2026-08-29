import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useGameSocket } from "../src/hooks/useGameSocket";
import { useAuthStore } from "../src/store/auth.store";
import { useGameStore } from "../src/store/game.store";
import type { CardPlayedPayload } from "../src/types";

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
    off: (event: string, fn?: (...args: unknown[]) => void) => {
      listeners[event] = fn ? (listeners[event] ?? []).filter((f) => f !== fn) : [];
      return socket;
    },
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
  const trigger = (event: string, ...args: unknown[]) => {
    (listeners[event] ?? []).forEach((fn) => fn(...args));
  };
  const reset = () => {
    socket.emitted.length = 0;
    Object.keys(listeners).forEach((key) => delete listeners[key]);
    ackResult.success = true;
    ackResult.statusCode = undefined;
    ackResult.errors = undefined;
  };
  return { socket, trigger, reset, ackResult };
});

vi.mock("../src/sockets/socket", () => ({
  getSocket: () => socketMock.socket,
  connectSocket: vi.fn(() => socketMock.socket.connect()),
  resetSocket: vi.fn(),
}));

import { connectSocket, resetSocket } from "../src/sockets/socket";

const renderGameSocket = (gameId: number | string, queryClient: QueryClient) => {
  const wrapper = ({ children }: { children?: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => useGameSocket(gameId), { wrapper });
};

describe("useGameSocket", () => {
  beforeEach(() => {
    socketMock.reset();
    vi.clearAllMocks();
    useGameStore.getState().reset();
  });

  it("se conecta, hace join y queda conectado al montar", () => {
    // Arrange
    const queryClient = new QueryClient();

    // Act
    const { result } = renderGameSocket(4, queryClient);

    // Assert
    expect(connectSocket).toHaveBeenCalledTimes(1);
    expect(socketMock.socket.emitted).toContainEqual(["join", 4]);
    expect(result.current.isConnected).toBe(true);
  });

  it("al reconectar (nuevo 'connect') re-hace join", () => {
    // Arrange
    const queryClient = new QueryClient();
    renderGameSocket(4, queryClient);

    // Act
    socketMock.trigger("connect");

    // Assert
    const joins = socketMock.socket.emitted.filter(([event]) => event === "join");
    expect(joins).toHaveLength(2);
  });

  it("cards-dealt invalida /state y /hand para rehidratar", () => {
    // Arrange
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    renderGameSocket(4, queryClient);

    // Act
    socketMock.trigger("cards-dealt", { message: "Cards dealt successfully" });

    // Assert
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["game-state", 4] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["hand", 4] });
  });

  it("reconnect re-hace join e invalida /state y /hand", () => {
    // Arrange
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    renderGameSocket(4, queryClient);

    // Act
    act(() => socketMock.trigger("reconnect"));

    // Assert
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["game-state", 4] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["hand", 4] });
    const joins = socketMock.socket.emitted.filter(([event]) => event === "join");
    expect(joins).toHaveLength(2);
  });

  it("el connect inicial NO invalida /state ni /hand (evita la carrera)", () => {
    // Arrange
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    // Act
    renderGameSocket(4, queryClient);

    // Assert
    expect(invalidateSpy).not.toHaveBeenCalledWith({ queryKey: ["game-state", 4] });
  });

  it("card-played actualiza el store a traves de game-events", async () => {
    // Arrange
    const queryClient = new QueryClient();
    useGameStore.getState().setMyIdentity(1, "alice");
    useGameStore.getState().setPlayers({
      alice: { cardCount: 3, unoCalled: false },
    });
    useGameStore.getState().setMyHand([{ color: "red", value: "3" }]);
    useGameStore.getState().setTopCard({ color: "red", value: "7" });
    renderGameSocket(4, queryClient);

    const payload: CardPlayedPayload = {
      user_id: 1,
      user: "alice",
      card: { color: "red", value: "3" },
      message: "Card played successfully",
      current_player: "bob",
      direction: 1,
      deck_remaining: 39,
      cards: 0,
    };

    // Act
    socketMock.trigger("card-played", payload);

    // Assert
    await waitFor(() => {
      const s = useGameStore.getState();
      expect(s.topCard).toEqual({ color: "red", value: "3" });
      expect(s.currentPlayer).toBe("bob");
      expect(s.myHand).toEqual([]);
    });
  });

  it("la accion leave emite 'leave' con ACK y resuelve la Promise (H33)", async () => {
    // Arrange
    const queryClient = new QueryClient();
    const { result } = renderGameSocket(4, queryClient);

    // Act
    await result.current.actions.leave();

    // Assert: el evento lleva el gameId y un callback ACK como ultimo arg.
    const leaveCall = socketMock.socket.emitted.find(([event]) => event === "leave");
    expect(leaveCall).toBeDefined();
    expect(leaveCall?.[1]).toBe(4);
    expect(typeof leaveCall?.[2]).toBe("function");
  });

  it("joined (servidor) refresca /state y /hand (H46)", () => {
    // Arrange: se observa la invalidacion de queries del QueryClient real.
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    renderGameSocket(4, queryClient);

    // Act: el servidor confirma la membresia a la sala.
    act(() => socketMock.trigger("joined", { game_id: 4, user: "alice" }));

    // Assert: con los datos ya accesibles se refrescan /state + /hand.
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["game-state", 4] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["hand", 4] });
  });

  it("playCard emite con ACK y resuelve cuando el servidor acepta (H37)", async () => {
    // Arrange
    const queryClient = new QueryClient();
    const { result } = renderGameSocket(4, queryClient);

    // Act
    await act(async () => {
      await result.current.actions.playCard({ color: "red", value: "5" });
    });

    // Assert: el payload lleva la carta y el ultimo arg es el callback ACK.
    const playCall = socketMock.socket.emitted.find(([event]) => event === "play-card");
    expect(playCall).toBeDefined();
    expect(playCall?.[1]).toMatchObject({ gameId: 4, card: { color: "red", value: "5" } });
    expect(typeof playCall?.[2]).toBe("function");
  });

  it("playCard rechaza cuando el ACK del servidor falla (H37)", async () => {
    // Arrange: el servidor rechaza la jugada.
    const queryClient = new QueryClient();
    const { result } = renderGameSocket(4, queryClient);
    socketMock.ackResult.success = false;
    socketMock.ackResult.statusCode = 400;
    socketMock.ackResult.errors = ["No es tu turno."];

    // Act
    let errorMessage = "";
    await act(async () => {
      try {
        await result.current.actions.playCard({ color: "red", value: "5" });
      } catch (error) {
        errorMessage = (error as Error).message;
      }
    });

    // Assert: el error del ACK llega a quien llamo (GamePage lo muestra).
    expect(errorMessage).toBe("No es tu turno.");
  });

  it("drawCard emite con ACK y resuelve cuando el servidor acepta (H37)", async () => {
    // Arrange
    const queryClient = new QueryClient();
    const { result } = renderGameSocket(4, queryClient);

    // Act
    await act(async () => {
      await result.current.actions.drawCard();
    });

    // Assert: el evento lleva el gameId y un callback ACK.
    const drawCall = socketMock.socket.emitted.find(([event]) => event === "draw-card");
    expect(drawCall).toBeDefined();
    expect(drawCall?.[1]).toBe(4);
    expect(typeof drawCall?.[2]).toBe("function");
  });

  it("player-left actualiza el store (quita al jugador que abandono)", () => {
    // Arrange
    const queryClient = new QueryClient();
    useGameStore.getState().setMyIdentity(1, "alice");
    useGameStore.getState().setUsernameById({ 1: "alice", 2: "bob" });
    useGameStore.getState().setPlayers({
      alice: { cardCount: 3, unoCalled: false },
      bob: { cardCount: 4, unoCalled: false },
    });
    renderGameSocket(4, queryClient);

    // Act
    socketMock.trigger("player-left", {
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
    expect(s.lastEvent).toMatchObject({ name: "player-left" });
  });

  it("al desmontar resetea el socket (sala limpia para la siguiente partida)", () => {
    // Arrange
    const queryClient = new QueryClient();
    const { unmount } = renderGameSocket(4, queryClient);

    // Act
    unmount();

    // Assert
    expect(resetSocket).toHaveBeenCalledTimes(1);
  });

  it("connect_error con token invalido limpia la sesion y redirige a login", () => {
    // Arrange
    const assign = vi.fn();
    Object.defineProperty(window, "location", {
      value: { assign },
      writable: true,
      configurable: true,
    });
    const queryClient = new QueryClient();
    useAuthStore.getState().setSession("token", { username: "alice", email: "a@b.c" });
    renderGameSocket(4, queryClient);

    // Act
    act(() => socketMock.trigger("connect_error", new Error("Token invalido o expirado.")));

    // Assert
    expect(useAuthStore.getState().token).toBeNull();
    expect(assign).toHaveBeenCalledWith("/login");
  });
});
