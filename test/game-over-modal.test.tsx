import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GameOverModal } from "../src/components/modals/GameOverModal";

describe("GameOverModal", () => {
  it("muestra el ganador y los puntajes", () => {
    // Act
    render(
      <GameOverModal
        winner="bob"
        scores={{ alice: 40, bob: 120 }}
        onBackToLobby={() => {}}
      />
    );

    // Assert
    expect(screen.getByText(/Gano bob/)).toBeInTheDocument();
    expect(screen.getByTestId("score-alice")).toHaveTextContent("40");
    expect(screen.getByTestId("score-bob")).toHaveTextContent("120");
  });

  it("vuelve al lobby", async () => {
    // Arrange
    const user = userEvent.setup();
    const onBackToLobby = vi.fn();

    // Act
    render(<GameOverModal winner="bob" scores={null} onBackToLobby={onBackToLobby} />);
    await user.click(screen.getByRole("button", { name: "Volver al lobby" }));

    // Assert
    expect(onBackToLobby).toHaveBeenCalledTimes(1);
  });
});
