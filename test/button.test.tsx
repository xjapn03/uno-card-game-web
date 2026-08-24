import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "../src/components/ui/Button";

describe("Button", () => {
  it("renderiza el texto y dispara onClick", async () => {
    // Arrange
    const user = userEvent.setup();
    const onClick = vi.fn();

    // Act
    render(<Button onClick={onClick}>Iniciar</Button>);
    await user.click(screen.getByRole("button", { name: "Iniciar" }));

    // Assert
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("se deshabilita y no dispara el handler", async () => {
    // Arrange
    const user = userEvent.setup();
    const onClick = vi.fn();

    // Act
    render(
      <Button onClick={onClick} disabled>
        Iniciar
      </Button>
    );
    await user.click(screen.getByRole("button", { name: "Iniciar" }));

    // Assert
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Iniciar" })).toBeDisabled();
  });
});
