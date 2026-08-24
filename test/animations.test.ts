import { describe, expect, it, vi, beforeEach } from "vitest";
import gsap from "gsap";
import {
  animateDeal,
  flyElement,
  killPulse,
  popCounter,
  popUnoBadge,
  pulseTurn,
  shakeSeat,
} from "../src/animations/table";
import { celebrateWin } from "../src/animations/celebrate";
import { prefersReducedMotion } from "../src/animations/accessibility";

vi.mock("gsap", () => {
  const tween = { kill: vi.fn() };
  return {
    default: {
      to: vi.fn(() => tween),
      fromTo: vi.fn(() => tween),
      set: vi.fn(),
    },
  };
});

vi.mock("canvas-confetti", () => ({ default: vi.fn() }));

import confetti from "canvas-confetti";

describe("animations · table", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("pulseTurn crea un tween infinito con yoyo", () => {
    // Arrange
    const el = document.createElement("div");

    // Act
    const tween = pulseTurn(el);

    // Assert
    expect(gsap.to).toHaveBeenCalledWith(el, expect.objectContaining({ repeat: -1, yoyo: true }));
    expect(tween).toBeDefined();
  });

  it("killPulse mata el tween", () => {
    // Arrange
    const tween = { kill: vi.fn() };

    // Act
    killPulse(tween as never);

    // Assert
    expect(tween.kill).toHaveBeenCalledTimes(1);
  });

  it("shakeSeat anima x con rebote", () => {
    // Arrange
    const el = document.createElement("div");

    // Act
    shakeSeat(el);

    // Assert
    expect(gsap.fromTo).toHaveBeenCalledWith(el, expect.anything(), expect.objectContaining({ repeat: 5 }));
  });

  it("popUnoBadge usa escala elastica", () => {
    // Arrange
    const el = document.createElement("div");

    // Act
    popUnoBadge(el);

    // Assert
    expect(gsap.fromTo).toHaveBeenCalledWith(
      el,
      expect.objectContaining({ scale: 0 }),
      expect.objectContaining({ ease: "elastic.out(1, 0.4)" })
    );
  });

  it("popCounter usa back.out", () => {
    // Arrange
    const el = document.createElement("div");

    // Act
    popCounter(el);

    // Assert
    expect(gsap.fromTo).toHaveBeenCalledWith(
      el,
      expect.objectContaining({ scale: 1.5 }),
      expect.objectContaining({ ease: "back.out(2)" })
    );
  });

  it("animateDeal aplica stagger a las cartas de la mano", () => {
    // Arrange
    const cards = [document.createElement("div"), document.createElement("div")];

    // Act
    animateDeal(cards);

    // Assert
    expect(gsap.fromTo).toHaveBeenCalledWith(
      cards,
      expect.objectContaining({ opacity: 0 }),
      expect.objectContaining({ stagger: 0.06 })
    );
  });

  it("flyElement calcula el desplazamiento entre dos rects", () => {
    // Arrange
    const el = document.createElement("div");
    const from = { left: 10, top: 20 } as DOMRect;
    const to = { left: 110, top: 80 } as DOMRect;

    // Act
    flyElement(el, from, to);

    // Assert
    expect(gsap.fromTo).toHaveBeenCalledWith(
      el,
      expect.anything(),
      expect.objectContaining({ x: 100, y: 60 })
    );
  });

  it("celebrateWin lanza confetti", () => {
    // Act
    celebrateWin();

    // Assert
    expect(confetti).toHaveBeenCalled();
  });

  it("prefersReducedMotion devuelve false sin matchMedia (jsdom)", () => {
    // Act/Assert
    expect(prefersReducedMotion()).toBe(false);
  });
});
