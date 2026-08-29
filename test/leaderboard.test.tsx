import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import * as statsApi from "../src/api/stats.api";
import { Leaderboard } from "../src/components/lobby/Leaderboard";
import { renderWithProviders } from "./test-utils";

vi.mock("../src/api/stats.api", () => ({
  getLeaderboard: vi.fn(),
}));

const leaderboard = [
  { userId: 1, username: "alice", gamesPlayed: 5, gamesWon: 2, totalScore: 200 },
  { userId: 2, username: "bob", gamesPlayed: 3, gamesWon: 3, totalScore: 150 },
  { userId: 3, username: "carlos", gamesPlayed: 1, gamesWon: 0, totalScore: 0 },
];

describe("Leaderboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("muestra un spinner mientras carga", () => {
    // Arrange: la promesa queda pendiente hasta que se resuelve manualmente.
    let resolveFetch: (value: unknown) => void;
    vi.mocked(statsApi.getLeaderboard).mockReturnValue(
      new Promise((resolve) => {
        resolveFetch = resolve;
      }) as never
    );

    // Act
    renderWithProviders(<Leaderboard />);

    // Assert
    expect(screen.getByText(/cargando tabla de posiciones/i)).toBeInTheDocument();

    // Cleanup: resolver para no dejar timers colgados.
    resolveFetch!({ data: [] });
  });

  it("renderiza el ranking con posiciones, medallas y datos de cada jugador", async () => {
    // Arrange
    vi.mocked(statsApi.getLeaderboard).mockResolvedValue({ data: leaderboard } as never);

    // Act
    renderWithProviders(<Leaderboard />);

    // Assert
    expect(await screen.findByText(/top jugadores globales/i)).toBeInTheDocument();

    // Ranking en orden de aparicion (1, 2, 3).
    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(4); // header + 3 jugadores
    expect(rows[1]).toHaveTextContent("1");
    expect(rows[1]).toHaveTextContent("alice");
    expect(rows[1]).toHaveTextContent("200");
    expect(rows[1]).toHaveTextContent("2");
    expect(rows[1]).toHaveTextContent("5");
    expect(rows[2]).toHaveTextContent("2");
    expect(rows[2]).toHaveTextContent("bob");
    expect(rows[3]).toHaveTextContent("3");
    expect(rows[3]).toHaveTextContent("carlos");
  });

  it("muestra el estado vacio cuando no hay jugadores", async () => {
    // Arrange
    vi.mocked(statsApi.getLeaderboard).mockResolvedValue({ data: [] } as never);

    // Act
    renderWithProviders(<Leaderboard />);

    // Assert
    expect(await screen.findByText(/todavía no hay jugadores registrados/i)).toBeInTheDocument();
  });

  it("no renderiza nada cuando la consulta falla", async () => {
    // Arrange
    vi.mocked(statsApi.getLeaderboard).mockRejectedValue(new Error("network"));

    // Act
    renderWithProviders(<Leaderboard />);

    // Assert: el spinner desaparece y el componente devuelve null (sin tabla
    // ni titulo) cuando la consulta termina en error.
    await waitFor(() =>
      expect(screen.queryByText(/cargando tabla de posiciones/i)).not.toBeInTheDocument()
    );
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByText(/top jugadores globales/i)).not.toBeInTheDocument();
  });
});
