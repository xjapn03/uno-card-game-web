import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import { ToastViewport } from "../src/components/ui/ToastViewport";
import { useToastStore } from "../src/store/toast.store";

describe("ToastViewport", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useToastStore.getState().clearToasts();
  });

  afterEach(() => {
    vi.useRealTimers();
    useToastStore.getState().clearToasts();
  });

  it("muestra los toasts activos", () => {
    // Arrange
    useToastStore.getState().addError("No es tu turno.");
    useToastStore.getState().addSuccess("Listo");

    // Act
    render(<ToastViewport />);

    // Assert
    expect(screen.getByText("No es tu turno.")).toBeInTheDocument();
    expect(screen.getByText("Listo")).toBeInTheDocument();
  });

  it("se cierra manualmente con el boton", () => {
    // Arrange
    useToastStore.getState().addError("Fallo");
    render(<ToastViewport />);

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Cerrar notificacion" }));

    // Assert
    expect(screen.queryByText("Fallo")).not.toBeInTheDocument();
  });

  it("se descarta solo tras el timeout", () => {
    // Arrange
    useToastStore.getState().addError("Fallo");
    render(<ToastViewport />);
    expect(screen.getByText("Fallo")).toBeInTheDocument();

    // Act: avanzar el tiempo
    act(() => vi.advanceTimersByTime(6000));

    // Assert
    expect(screen.queryByText("Fallo")).not.toBeInTheDocument();
  });
});
