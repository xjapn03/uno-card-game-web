import { describe, expect, it, vi, afterEach, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useTapGuard } from "../src/hooks/useTapGuard";

describe("useTapGuard", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("ignora llamadas dentro de la ventana de 350ms", () => {
    // Arrange
    const { result } = renderHook(() => useTapGuard(350));
    const fn = vi.fn();

    // Act
    act(() => result.current(fn));
    act(() => result.current(fn));

    // Assert
    expect(fn).toHaveBeenCalledTimes(1);

    // Act: despues de la ventana vuelve a ejecutar
    act(() => vi.advanceTimersByTime(400));
    act(() => result.current(fn));

    // Assert
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
