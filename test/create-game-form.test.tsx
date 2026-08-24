import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import * as gamesApi from "../src/api/games.api";
import { CreateGameForm } from "../src/components/lobby/CreateGameForm";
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

describe("CreateGameForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("muestra errores de validacion al enviar vacio", async () => {
    // Arrange
    const user = userEvent.setup();
    renderWithProviders(<CreateGameForm />);

    // Act
    await user.click(screen.getByRole("button", { name: "Crear partida" }));

    // Assert
    expect(await screen.findByText("El titulo es obligatorio.")).toBeInTheDocument();
    expect(gamesApi.createGame).not.toHaveBeenCalled();
  });

  it("crea la partida y navega a la sala de espera", async () => {
    // Arrange
    const user = userEvent.setup();
    vi.mocked(gamesApi.createGame).mockResolvedValue({
      data: { message: "Game created successfully", game_id: 5 },
    } as never);

    renderWithProviders(
      <Routes>
        <Route path="/" element={<CreateGameForm />} />
        <Route path="/games/:id" element={<p>sala-de-espera</p>} />
      </Routes>
    );

    // Act
    await user.type(screen.getByLabelText("Titulo de la partida"), "Partida del sabado");
    await user.click(screen.getByRole("button", { name: "Crear partida" }));

    // Assert
    await waitFor(() => expect(gamesApi.createGame).toHaveBeenCalledTimes(1));
    expect(gamesApi.createGame).toHaveBeenCalledWith({ title: "Partida del sabado", maxPlayers: 4 });
    expect(await screen.findByText("sala-de-espera")).toBeInTheDocument();
  });
});
