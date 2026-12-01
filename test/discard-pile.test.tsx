import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { DiscardPile } from "../src/components/cards/DiscardPile";

describe("DiscardPile", () => {
  it("muestra la carta superior", () => {
    // Act
    render(<DiscardPile topCard={{ color: "green", value: "8" }} />);

    // Assert
    expect(screen.getByTestId("card-green-8")).toBeInTheDocument();
  });

  it("muestra un placeholder sin carta", () => {
    // Act
    render(<DiscardPile topCard={null} />);

    // Assert
    expect(screen.getByTestId("discard-empty")).toBeInTheDocument();
  });

  it("resalta el color activo tras un comodin", () => {
    // Act
    render(<DiscardPile topCard={{ color: "wild", value: "wild" }} activeColor="yellow" />);

    // Assert
    expect(screen.getByTestId("discard-halo")).toHaveClass("bg-uno-yellow");
  });
});
