import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HistoryPanel } from "../src/components/table/HistoryPanel";

const usernameById = { 1: "alice", 2: "bob" };

describe("HistoryPanel", () => {
  it("muestra las entradas del historial", () => {
    // Arrange
    const entries = [
      { type: "play", userId: 1, card: { color: "red", value: "5" }, at: "" },
      { type: "draw", userId: 2, card: { color: "green", value: "9" }, at: "" },
    ] as const;

    // Act
    render(<HistoryPanel entries={entries as never} usernameById={usernameById} onClose={() => {}} />);

    // Assert
    expect(screen.getByText("alice jugo un 5 rojo")).toBeInTheDocument();
    expect(screen.getByText("bob robo una carta")).toBeInTheDocument();
  });

  it("muestra un estado vacio sin movimientos", () => {
    // Act
    render(<HistoryPanel entries={[]} usernameById={usernameById} onClose={() => {}} />);

    // Assert
    expect(screen.getByText(/sin movimientos/i)).toBeInTheDocument();
  });

  it("cierra con el boton", async () => {
    // Arrange
    const user = userEvent.setup();
    const onClose = vi.fn();

    // Act
    render(<HistoryPanel entries={[]} usernameById={usernameById} onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "Cerrar historial" }));

    // Assert
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
