import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Card } from "../src/components/cards/Card";

describe("Card", () => {
  it("renderiza el valor de una carta", () => {
    // Arrange/Act
    render(<Card card={{ color: "red", value: "7" }} />);

    // Assert
    expect(screen.getByTestId("card-red-7")).toBeInTheDocument();
    expect(screen.getAllByText("7").length).toBeGreaterThan(0);
  });

  it("muestra el dorso cuando faceDown", () => {
    // Act
    render(<Card card={{ color: "blue", value: "5" }} faceDown />);

    // Assert
    expect(screen.getByTestId("card-back")).toBeInTheDocument();
    expect(screen.queryByTestId("card-blue-5")).not.toBeInTheDocument();
  });

  it("resalta una carta jugable", () => {
    // Act
    render(<Card card={{ color: "green", value: "3" }} playable />);

    // Assert
    expect(screen.getByTestId("card-green-3")).toHaveClass("ring-2");
  });

  it("atenua una carta no jugable", () => {
    // Act
    render(<Card card={{ color: "green", value: "3" }} dimmed />);

    // Assert
    expect(screen.getByTestId("card-green-3")).toHaveClass("opacity-40");
  });

  it("resalta una carta seleccionada", () => {
    // Act
    render(<Card card={{ color: "green", value: "3" }} selected />);

    // Assert
    expect(screen.getByTestId("card-green-3")).toHaveClass("ring-4");
  });

  it("dispara onClick al tocar", async () => {
    // Arrange
    const user = userEvent.setup();
    const onClick = vi.fn();

    // Act
    render(<Card card={{ color: "yellow", value: "skip" }} onClick={onClick} />);
    await user.click(screen.getByTestId("card-yellow-skip"));

    // Assert
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("incluye el color en el nombre accesible (H41)", () => {
    // Act
    render(<Card card={{ color: "red", value: "7" }} />);

    // Assert: "7 rojo" para lectores de pantalla y daltonicos (no solo color).
    expect(screen.getByTestId("card-red-7")).toHaveAccessibleName("7 rojo");
  });
});
