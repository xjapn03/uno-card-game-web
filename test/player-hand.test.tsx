import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PlayerHand } from "../src/components/cards/PlayerHand";
import type { Card } from "../src/types";

const hand: Card[] = [
  { color: "blue", value: "3" },
  { color: "red", value: "9" },
  { color: "wild", value: "wild" },
];

describe("PlayerHand", () => {
  it("resalta solo las cartas jugables sobre la carta superior", () => {
    // Arrange
    const topCard: Card = { color: "red", value: "7" };

    // Act
    render(<PlayerHand hand={hand} topCard={topCard} isMyTurn onPlayCard={() => {}} />);

    // Assert
    expect(screen.getByTestId("card-blue-3")).toHaveClass("opacity-40");
    expect(screen.getByTestId("card-red-9")).not.toHaveClass("opacity-40");
    expect(screen.getByTestId("card-wild-wild")).not.toHaveClass("opacity-40");
  });

  it("llama onPlayCard al tocar una carta jugable", async () => {
    // Arrange
    const user = userEvent.setup();
    const onPlayCard = vi.fn();
    render(<PlayerHand hand={hand} topCard={{ color: "red", value: "7" }} isMyTurn onPlayCard={onPlayCard} />);

    // Act
    await user.click(screen.getByTestId("card-red-9"));

    // Assert
    expect(onPlayCard).toHaveBeenCalledWith({ color: "red", value: "9" });
  });

  it("no permite jugar fuera de turno", async () => {
    // Arrange
    const user = userEvent.setup();
    const onPlayCard = vi.fn();
    render(<PlayerHand hand={hand} topCard={{ color: "red", value: "7" }} isMyTurn={false} onPlayCard={onPlayCard} />);

    // Act
    await user.click(screen.getByTestId("card-red-9"));

    // Assert
    expect(onPlayCard).not.toHaveBeenCalled();
  });
});
