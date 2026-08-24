import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TurnIndicator } from "../src/components/table/TurnIndicator";

describe("TurnIndicator", () => {
  it("muestra 'Tu turno' cuando es mi turno", () => {
    // Act
    render(<TurnIndicator currentPlayer="alice" isMyTurn direction={1} />);

    // Assert
    expect(screen.getByTestId("turn-indicator")).toHaveTextContent("Tu turno");
  });

  it("muestra de quien es el turno cuando no es el mio", () => {
    // Act
    render(<TurnIndicator currentPlayer="bob" isMyTurn={false} direction={1} />);

    // Assert
    expect(screen.getByTestId("turn-indicator")).toHaveTextContent("Turno de bob");
  });

  it("indica la direccion del turno", () => {
    // Act
    const { rerender } = render(<TurnIndicator currentPlayer="bob" isMyTurn={false} direction={1} />);
    expect(screen.getByTestId("direction-icon")).toHaveTextContent("↻");

    // Rerender con direccion antihoraria
    rerender(<TurnIndicator currentPlayer="bob" isMyTurn={false} direction={-1} />);
    expect(screen.getByTestId("direction-icon")).toHaveTextContent("↺");
  });
});
