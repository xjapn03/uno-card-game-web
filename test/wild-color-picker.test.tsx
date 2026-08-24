import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WildColorPicker } from "../src/components/modals/WildColorPicker";

describe("WildColorPicker", () => {
  it("ofrece los 4 colores", () => {
    // Act
    render(<WildColorPicker onConfirm={() => {}} />);

    // Assert
    ["red", "yellow", "green", "blue"].forEach((color) => {
      expect(screen.getByTestId(`color-${color}`)).toBeInTheDocument();
    });
  });

  it("confirma el color elegido", async () => {
    // Arrange
    const user = userEvent.setup();
    const onConfirm = vi.fn();

    // Act
    render(<WildColorPicker onConfirm={onConfirm} />);
    await user.click(screen.getByTestId("color-yellow"));

    // Assert
    expect(onConfirm).toHaveBeenCalledWith("yellow");
  });
});
