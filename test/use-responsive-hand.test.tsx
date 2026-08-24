import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useResponsiveHand } from "../src/hooks/useResponsiveHand";

const setViewport = (width: number) => {
  Object.defineProperty(window, "innerWidth", {
    value: width,
    configurable: true,
    writable: true,
  });
  window.dispatchEvent(new Event("resize"));
};

describe("useResponsiveHand", () => {
  beforeEach(() => {
    setViewport(1024);
  });

  afterEach(() => {
    setViewport(1024);
  });

  it("en pantalla pequeña (compact) usa cartas pequeñas y solapadas", () => {
    // Arrange
    setViewport(375);

    // Act
    const { result } = renderHook(() => useResponsiveHand(7));

    // Assert
    expect(result.current.tier).toBe("compact");
    expect(result.current.cardWidth).toBe(64);
    expect(result.current.cardHeight).toBe(92);
    expect(result.current.overlap).toBeGreaterThan(0);
  });

  it("en tablet (comfortable) no solapa las cartas", () => {
    // Arrange
    setViewport(768);

    // Act
    const { result } = renderHook(() => useResponsiveHand(7));

    // Assert
    expect(result.current.tier).toBe("comfortable");
    expect(result.current.overlap).toBe(0);
    expect(result.current.rotate(0, 7)).toBe(0);
  });

  it("en desktop (wide) genera un abanico con rotación por índice", () => {
    // Arrange
    setViewport(1280);

    // Act
    const { result } = renderHook(() => useResponsiveHand(7));

    // Assert
    expect(result.current.tier).toBe("wide");
    expect(result.current.rotate(0, 7)).toBeLessThan(0);
    expect(result.current.rotate(6, 7)).toBeGreaterThan(0);
    expect(result.current.rotate(3, 7)).toBe(0);
  });

  it("reacciona al evento resize cambiando de tier", () => {
    // Arrange
    const { result } = renderHook(() => useResponsiveHand(7));
    expect(result.current.tier).toBe("wide");

    // Act
    act(() => setViewport(480));

    // Assert
    expect(result.current.tier).toBe("compact");
  });
});
