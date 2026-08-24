import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

afterEach(() => {
  cleanup();
});

// canvas-confetti no tiene canvas en jsdom; se mockea para todos los tests.
vi.mock("canvas-confetti", () => ({ default: vi.fn() }));
