import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AxiosError } from "axios";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import * as gamesApi from "../src/api/games.api";
import * as gameStateApi from "../src/api/game-state.api";
import WaitingRoomPage from "../src/pages/WaitingRoomPage";
import { useAuthStore } from "../src/store/auth.store";
import { useToastStore } from "../src/store/toast.store";
import { renderWithProviders } from "./test-utils";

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

const waitingGame = {
  id: 4,
  title: "Partida 4",
  status: "waiting",
  maxPlayers: 4,
  creatorId: 1,
  createdAt: "2026-08-24T10:00:00.000Z",
  updatedAt: "2026-08-24T10:00:00.000Z",
};

const activeGame = { ...waitingGame, status: "active" };

const roster = [
  { user_id: 1, user: "alice", is_ready: false },
  { user_id: 2, user: "bob", is_ready: true },
];

const renderRoom = (route = "/games/4") =>
  renderWithProviders(
    <Routes>
      <Route path="/games/:id" element={<WaitingRoomPage />} />
      <Route path="/games/:id/table" element={<p>mesa-de-juego</p>} />
      <Route path="/" element={<p>lobby</p>} />
    </Routes>,
    route
  );

describe("WaitingRoomPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.getState().setSession("token", { username: "alice", email: "a@b.c" });
    vi.mocked(gamesApi.getGame).mockResolvedValue({ data: waitingGame } as never);
    vi.mocked(gameStateApi.getPlayers).mockResolvedValue({ data: { game_id: 4, players: roster } } as never);
  });

  afterEach(() => {
    // Restaura spies de window (p. ej. window.confirm) entre tests.
    vi.restoreAllMocks();
  });

  it("muestra el roster con el estado de listo de cada jugador", async () => {
    // Act
    renderRoom();

    // Assert
    expect(await screen.findByText("alice")).toBeInTheDocument();
    const bobRow = (await screen.findByText("bob")).closest("li");
    expect(bobRow).not.toBeNull();
    expect(within(bobRow as HTMLElement).getByText("Listo")).toBeInTheDocument();
  });

  it("muestra error con reintento si el fetch de la partida falla (H21)", async () => {
    // Arrange: fallo de red al cargar la sala de espera.
    const user = userEvent.setup();
    vi.mocked(gamesApi.getGame)
      .mockRejectedValueOnce(new Error("Network Error"))
      .mockResolvedValueOnce({ data: waitingGame } as never);

    // Act
    renderRoom();

    // Assert: estado de error explicito (no un Spinner infinito)
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /no se pudo cargar la sala de espera/i
    );

    // Al reintentar, la sala carga normalmente.
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Partida 4")).toBeInTheDocument();
    expect(gamesApi.getGame).toHaveBeenCalledTimes(2);
  });

  it("marcarse listo llama a POST ready", async () => {
    // Arrange
    const user = userEvent.setup();
    vi.mocked(gamesApi.setPlayerReady).mockResolvedValue({
      data: { message: "Player ready" },
    } as never);
    renderRoom();

    // Act
    await screen.findByText("alice");
    await user.click(screen.getByRole("button", { name: "Marcarme listo" }));

    // Assert
    await waitFor(() => expect(gamesApi.setPlayerReady).toHaveBeenCalledWith("4"));
  });

  it("muestra un toast si marcarse listo falla", async () => {
    // Arrange
    const user = userEvent.setup();
    useToastStore.getState().clearToasts();
    vi.mocked(gamesApi.setPlayerReady).mockRejectedValue(
      new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, undefined, {
        status: 409,
        data: { errors: ["No puedes marcarte listo."] },
      } as never)
    );
    renderRoom();

    // Act
    await screen.findByText("alice");
    await user.click(screen.getByRole("button", { name: "Marcarme listo" }));

    // Assert
    await waitFor(() =>
      expect(useToastStore.getState().toasts[0]?.message).toBe("No puedes marcarte listo.")
    );
  });

  it("el boton de iniciar aparece solo para el creador", async () => {
    // Arrange (creatorId=1 = alice)
    renderRoom();

    // Act
    await screen.findByText("alice");

    // Assert
    const startButton = screen.getByRole("button", { name: "Iniciar partida" });
    expect(startButton).toBeDisabled();
  });

  it("el boton de iniciar no aparece para un jugador que no es creador", async () => {
    // Arrange (creatorId=2 = bob)
    vi.mocked(gamesApi.getGame).mockResolvedValue({
      data: { ...waitingGame, creatorId: 2 },
    } as never);

    // Act
    renderRoom();

    // Assert
    await screen.findByText("alice");
    expect(screen.queryByRole("button", { name: "Iniciar partida" })).not.toBeInTheDocument();
  });

  it("inicia la partida cuando todos estan listos y navega a repartir", async () => {
    // Arrange: alice tambien lista -> todos listos, boton habilitado.
    const user = userEvent.setup();
    vi.mocked(gameStateApi.getPlayers).mockResolvedValue({
      data: {
        game_id: 4,
        players: [
          { user_id: 1, user: "alice", is_ready: true },
          { user_id: 2, user: "bob", is_ready: true },
        ],
      },
    } as never);
    renderRoom();

    // Act
    const startButton = await screen.findByRole("button", { name: "Iniciar partida" });
    await user.click(startButton);

    // Assert
    await waitFor(() => expect(gamesApi.startGame).toHaveBeenCalledWith("4"));
  });

  it("abandonar pide confirmacion en modal y navega al lobby (H36)", async () => {
    // Arrange: el modal propio (ConfirmDialog) reemplaza window.confirm.
    const user = userEvent.setup();
    vi.mocked(gamesApi.leaveGame).mockResolvedValue({
      data: { message: "User left the game successfully" },
    } as never);
    renderRoom();

    // Act: abrir la confirmacion y aceptarla.
    await screen.findByText("alice");
    await user.click(screen.getByRole("button", { name: "Abandonar partida" }));
    await user.click(screen.getByRole("button", { name: "Sí, abandonar" }));

    // Assert
    await waitFor(() => expect(gamesApi.leaveGame).toHaveBeenCalledWith("4"));
    expect(await screen.findByText("lobby")).toBeInTheDocument();
  });

  it("cancelar la confirmacion no abandona (H36)", async () => {
    // Arrange
    const user = userEvent.setup();
    vi.mocked(gamesApi.leaveGame).mockResolvedValue({
      data: { message: "User left the game successfully" },
    } as never);
    renderRoom();

    // Act: abrir el modal y cancelar.
    await screen.findByText("alice");
    await user.click(screen.getByRole("button", { name: "Abandonar partida" }));
    await user.click(screen.getByRole("button", { name: "Volver" }));

    // Assert: no se abandona y seguimos en la sala.
    expect(gamesApi.leaveGame).not.toHaveBeenCalled();
    expect(screen.getByText("Partida 4")).toBeInTheDocument();
  });

  it("al estar listo muestra 'Cancelar listo' y llama a unready (H35)", async () => {
    // Arrange: alice ya esta lista en el roster.
    const user = userEvent.setup();
    vi.mocked(gameStateApi.getPlayers).mockResolvedValue({
      data: {
        game_id: 4,
        players: [
          { user_id: 1, user: "alice", is_ready: true },
          { user_id: 2, user: "bob", is_ready: true },
        ],
      },
    } as never);
    vi.mocked(gamesApi.setPlayerUnready).mockResolvedValue({
      data: { message: "Player not ready" },
    } as never);
    renderRoom();

    // Act
    await screen.findByText("alice");
    await user.click(screen.getByRole("button", { name: "Cancelar listo" }));

    // Assert
    await waitFor(() => expect(gamesApi.setPlayerUnready).toHaveBeenCalledWith("4"));
  });

  it("con el juego activo muestra repartir y navega a la mesa al repartir", async () => {
    // Arrange
    const user = userEvent.setup();
    vi.mocked(gamesApi.getGame).mockResolvedValue({ data: activeGame } as never);
    vi.mocked(gamesApi.dealCards).mockResolvedValue({
      data: { message: "Cards dealt successfully", players_dealt: 2, cards_per_player: 7 },
    } as never);
    renderRoom();

    // Act
    const dealButton = await screen.findByRole("button", { name: "Repartir cartas" });
    await user.click(dealButton);

    // Assert
    await waitFor(() => expect(gamesApi.dealCards).toHaveBeenCalledWith("4"));
    expect(await screen.findByText("mesa-de-juego")).toBeInTheDocument();
  });

  it("con el juego activo y ya repartido navega a la mesa (los demas no se quedan en la sala)", async () => {
    // Arrange
    vi.mocked(gamesApi.getGame).mockResolvedValue({ data: activeGame } as never);
    vi.mocked(gameStateApi.getGameState).mockResolvedValue({
      data: {
        game_id: 4,
        state: "active",
        current_player: "alice",
        direction: 1,
        players: {
          alice: { cards: 7, uno_called: false },
          bob: { cards: 7, uno_called: false },
        },
        top_card: { color: "red", value: "7" },
        deck_remaining: 50,
        turn_history: [],
        winner: null,
        scores: null,
      },
    } as never);

    // Act
    renderRoom();

    // Assert: la navegacion automatica lleva a la mesa
    expect(await screen.findByText("mesa-de-juego")).toBeInTheDocument();
  });
});
