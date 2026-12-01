import { beforeEach, describe, expect, it, vi } from "vitest";
import { AxiosError } from "axios";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import * as gamesApi from "../src/api/games.api";
import { GamesList } from "../src/components/lobby/GamesList";
import { useToastStore } from "../src/store/toast.store";
import { renderWithProviders } from "./test-utils";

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

const waitingGame = {
  id: 3,
  title: "Partida 3",
  status: "waiting",
  maxPlayers: 4,
  creatorId: 1,
  createdAt: "2026-08-24T10:00:00.000Z",
  updatedAt: "2026-08-24T10:00:00.000Z",
};

const renderLobby = () =>
  renderWithProviders(
    <Routes>
      <Route path="/" element={<GamesList />} />
      <Route path="/games/:id" element={<p>sala-de-espera</p>} />
    </Routes>
  );

describe("GamesList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useToastStore.getState().clearToasts();
  });

  it("muestra un estado vacio cuando no hay partidas disponibles", async () => {
    // Arrange
    vi.mocked(gamesApi.listGames).mockResolvedValue({ data: [] } as never);

    // Act
    renderLobby();

    // Assert
    expect(await screen.findByText(/aun no hay partidas/i)).toBeInTheDocument();
  });

  it("muestra error con reintento si el fetch falla, no 'no hay partidas' (H22)", async () => {
    // Arrange: fallo de red en el poll del lobby.
    const user = userEvent.setup();
    vi.mocked(gamesApi.listGames)
      .mockRejectedValueOnce(new Error("Network Error"))
      .mockResolvedValueOnce({ data: [waitingGame] } as never);

    // Act
    renderLobby();

    // Assert: estado de error explicito (no el mensaje de lista vacia)
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /no se pudieron cargar las partidas/i
    );
    expect(screen.queryByText(/aun no hay partidas/i)).not.toBeInTheDocument();

    // Al reintentar, se vuelve a consultar y se muestra la lista.
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Partida 3")).toBeInTheDocument();
    expect(gamesApi.listGames).toHaveBeenCalledTimes(2);
  });

  it("lista solo las partidas en estado waiting", async () => {
    // Arrange
    vi.mocked(gamesApi.listGames).mockResolvedValue({
      data: [
        waitingGame,
        { ...waitingGame, id: 9, status: "active", title: "En curso" },
      ],
    } as never);

    // Act
    renderLobby();

    // Assert
    expect(await screen.findByText("Partida 3")).toBeInTheDocument();
    expect(screen.queryByText("En curso")).not.toBeInTheDocument();
  });

  it("se une a una partida y navega a la sala de espera", async () => {
    // Arrange
    const user = userEvent.setup();
    vi.mocked(gamesApi.listGames).mockResolvedValue({ data: [waitingGame] } as never);
    vi.mocked(gamesApi.joinGame).mockResolvedValue({
      data: { message: "User joined the game successfully" },
    } as never);

    // Act
    renderLobby();
    await screen.findByText("Partida 3");
    await user.click(screen.getByRole("button", { name: "Unirse" }));

    // Assert
    await waitFor(() => expect(gamesApi.joinGame).toHaveBeenCalledWith(3));
    expect(await screen.findByText("sala-de-espera")).toBeInTheDocument();
  });

  it("si ya esta unido (409), igual navega a la sala", async () => {
    // Arrange
    const user = userEvent.setup();
    vi.mocked(gamesApi.listGames).mockResolvedValue({ data: [waitingGame] } as never);
    vi.mocked(gamesApi.joinGame).mockRejectedValue(
      new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, undefined, {
        status: 409,
        data: { errors: ["El usuario ya esta en el juego."] },
      } as never)
    );

    // Act
    renderLobby();
    await screen.findByText("Partida 3");
    await user.click(screen.getByRole("button", { name: "Unirse" }));

    // Assert
    expect(await screen.findByText("sala-de-espera")).toBeInTheDocument();
  });

  it("muestra un toast si unirse falla por otra razon", async () => {
    // Arrange
    const user = userEvent.setup();
    vi.mocked(gamesApi.listGames).mockResolvedValue({ data: [waitingGame] } as never);
    vi.mocked(gamesApi.joinGame).mockRejectedValue(
      new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, undefined, {
        status: 403,
        data: { errors: ["El juego no acepta nuevos jugadores."] },
      } as never)
    );

    // Act
    renderLobby();
    await screen.findByText("Partida 3");
    await user.click(screen.getByRole("button", { name: "Unirse" }));

    // Assert
    await waitFor(() =>
      expect(useToastStore.getState().toasts[0]?.message).toBe(
        "El juego no acepta nuevos jugadores."
      )
    );
  });
});
