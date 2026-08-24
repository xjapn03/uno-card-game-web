import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PlayerHand } from "../src/components/cards/PlayerHand";
import type { Card } from "../src/types";

const setViewport = (width: number) => {
  Object.defineProperty(window, "innerWidth", {
    value: width,
    configurable: true,
    writable: true,
  });
  window.dispatchEvent(new Event("resize"));
};

const hand: Card[] = [
  { color: "blue", value: "3" },
  { color: "red", value: "9" },
  { color: "wild", value: "wild" },
];

describe("PlayerHand", () => {
  beforeEach(() => {
    setViewport(1280);
  });

  afterEach(() => {
    setViewport(1280);
  });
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

  it("en desktop aplica rotacion de abanico a las cartas", () => {
    // Arrange
    setViewport(1280);

    // Act
    render(<PlayerHand hand={hand} topCard={{ color: "red", value: "7" }} isMyTurn onPlayCard={() => {}} />);

    // Assert
    const card = screen.getByTestId("card-red-9");
    expect(card.style.transform).toMatch(/rotate\(/);
    expect(card.style.width).toBe("80px");
  });

  it("en mobile compact solapa las cartas (marginRight negativo)", () => {
    // Arrange
    setViewport(375);

    // Act
    render(<PlayerHand hand={hand} topCard={{ color: "red", value: "7" }} isMyTurn onPlayCard={() => {}} />);

    // Assert
    const card = screen.getByTestId("card-blue-3");
    expect(card.style.width).toBe("64px");
    expect(card.style.marginRight).toBe("-26px");
  });
});
