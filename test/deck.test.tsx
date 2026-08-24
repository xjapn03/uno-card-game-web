import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Deck } from "../src/components/cards/Deck";

describe("Deck", () => {
  it("muestra el mazo restante", () => {
    // Act
    render(<Deck count={33} onDraw={() => {}} />);

    // Assert
    expect(screen.getByTestId("deck-count")).toHaveTextContent("33");
    expect(screen.getByTestId("deck-back")).toBeInTheDocument();
  });

  it("roba al tocar el mazo", async () => {
    // Arrange
    const user = userEvent.setup();
    const onDraw = vi.fn();

    // Act
    render(<Deck count={33} onDraw={onDraw} />);
    await user.click(screen.getByTestId("deck-back"));

    // Assert
    expect(onDraw).toHaveBeenCalledTimes(1);
  });

  it("no roba cuando esta deshabilitado", async () => {
    // Arrange
    const user = userEvent.setup();
    const onDraw = vi.fn();

    // Act
    render(<Deck count={33} disabled onDraw={onDraw} />);
    await user.click(screen.getByTestId("deck-back"));

    // Assert
    expect(onDraw).not.toHaveBeenCalled();
  });

  it("muestra la affordance R O B A R cuando esta habilitado", () => {
    // Act
    render(<Deck count={33} onDraw={() => {}} />);

    // Assert
    expect(screen.getByTestId("deck-draw-hint")).toBeInTheDocument();
  });

  it("oculta la affordance R O B A R cuando esta deshabilitado", () => {
    // Act
    render(<Deck count={33} disabled onDraw={() => {}} />);

    // Assert
    expect(screen.queryByTestId("deck-draw-hint")).not.toBeInTheDocument();
  });
});
