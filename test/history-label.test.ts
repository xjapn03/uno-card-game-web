import { describe, expect, it } from "vitest";
import { colorName, historyLabel } from "../src/components/table/HistoryPanel";

const usernameById = { 1: "alice", 2: "bob" };

describe("historyLabel", () => {
  it("describe una jugada de carta numerada", () => {
    // Arrange
    const entry = {
      type: "play",
      userId: 1,
      card: { color: "red", value: "5" },
      at: "2026-08-24T10:00:00Z",
    } as const;

    // Act/Assert
    expect(historyLabel(entry as never, usernameById)).toBe("alice jugo un 5 rojo");
  });

  it("describe una jugada de carta de accion (draw2)", () => {
    // Arrange
    const entry = {
      type: "play",
      userId: 2,
      card: { color: "blue", value: "draw2" },
      at: "2026-08-24T10:00:00Z",
    } as const;

    // Act/Assert
    expect(historyLabel(entry as never, usernameById)).toBe("bob jugo un +2 azul");
  });

  it("describe una jugada de comodin", () => {
    // Arrange
    const entry = {
      type: "play",
      userId: 1,
      card: { color: "wild", value: "wild4" },
      at: "2026-08-24T10:00:00Z",
    } as const;

    // Act/Assert
    expect(historyLabel(entry as never, usernameById)).toBe("alice jugo un comodin");
  });

  it("describe un robo", () => {
    // Arrange
    const entry = {
      type: "draw",
      userId: 2,
      card: { color: "green", value: "9" },
      at: "2026-08-24T10:00:00Z",
    } as const;

    // Act/Assert
    expect(historyLabel(entry as never, usernameById)).toBe("bob robo una carta");
  });

  it("describe un desafio UNO", () => {
    // Arrange
    const entry = {
      type: "challenge",
      challengerId: 1,
      challengedUserId: 2,
      cards: [],
      at: "2026-08-24T10:00:00Z",
    } as const;

    // Act/Assert
    expect(historyLabel(entry as never, usernameById)).toBe("alice desafio a bob");
  });

  it("usa un fallback cuando el userId no esta en el roster", () => {
    // Arrange
    const entry = {
      type: "draw",
      userId: 99,
      card: { color: "green", value: "9" },
      at: "2026-08-24T10:00:00Z",
    } as const;

    // Act/Assert
    expect(historyLabel(entry, {})).toBe("jugador-99 robo una carta");
  });
});

describe("colorName", () => {
  it("traduce los colores al espanol", () => {
    // Act/Assert
    expect(colorName("red")).toBe("rojo");
    expect(colorName("yellow")).toBe("amarillo");
    expect(colorName("green")).toBe("verde");
    expect(colorName("blue")).toBe("azul");
    expect(colorName("wild")).toBe("comodin");
  });
});
