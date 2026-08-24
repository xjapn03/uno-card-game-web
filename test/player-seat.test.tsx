import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { PlayerSeat } from "../src/components/table/PlayerSeat";

describe("PlayerSeat", () => {
  it("muestra nombre, conteo de cartas y si es mi asiento", () => {
    // Act
    render(<PlayerSeat username="alice" cardCount={4} unoCalled={false} isTurn={false} isMe />);

    // Assert
    expect(screen.getByText("alice")).toBeInTheDocument();
    expect(screen.getByText(/4/)).toBeInTheDocument();
    expect(screen.getByText(/\(tu\)/)).toBeInTheDocument();
  });

  it("muestra el badge UNO cuando lo declaro", () => {
    // Act
    render(<PlayerSeat username="bob" cardCount={1} unoCalled isTurn={false} />);

    // Assert
    expect(screen.getByTestId("uno-badge")).toBeInTheDocument();
  });

  it("resalta al jugador en turno", () => {
    // Act
    render(<PlayerSeat username="bob" cardCount={3} unoCalled={false} isTurn />);

    // Assert
    expect(screen.getByTestId("seat-bob")).toHaveClass("ring-uno-yellow");
  });
});
