import { describe, expect, it } from "vitest";
import { getPlayableCards, isCardPlayable } from "../src/game/card-play";
import type { Card } from "../src/types";

describe("isCardPlayable (misma regla que card-play.validator.js)", () => {
  it("cualquier carta es jugable sin carta superior", () => {
    // Arrange
    const card: Card = { color: "green", value: "3" };

    // Act
    const playable = isCardPlayable(card, null);

    // Assert
    expect(playable).toBe(true);
  });

  it("coincide por color", () => {
    // Arrange
    const top: Card = { color: "red", value: "7" };

    // Act/Assert
    expect(isCardPlayable({ color: "red", value: "2" }, top)).toBe(true);
  });

  it("coincide por numero/simbolo", () => {
    // Arrange
    const top: Card = { color: "red", value: "7" };

    // Act/Assert
    expect(isCardPlayable({ color: "blue", value: "7" }, top)).toBe(true);
  });

  it("no coincide por nada", () => {
    // Arrange
    const top: Card = { color: "red", value: "7" };

    // Act/Assert
    expect(isCardPlayable({ color: "blue", value: "2" }, top)).toBe(false);
  });

  it("un comodin (wild/wild4) siempre es jugable", () => {
    // Arrange
    const top: Card = { color: "red", value: "7" };

    // Act/Assert
    expect(isCardPlayable({ color: "wild", value: "wild" }, top)).toBe(true);
    expect(isCardPlayable({ color: "wild", value: "wild4" }, top)).toBe(true);
  });

  it("sobre un comodin en la pila cualquier carta es jugable (fix del backend)", () => {
    // Arrange
    const top: Card = { color: "wild", value: "wild" };

    // Act/Assert
    expect(isCardPlayable({ color: "blue", value: "2" }, top)).toBe(true);
  });
});

describe("getPlayableCards", () => {
  it("devuelve solo las jugables sobre la carta superior", () => {
    // Arrange
    const top: Card = { color: "red", value: "7" };
    const hand: Card[] = [
      { color: "blue", value: "3" },
      { color: "red", value: "9" },
      { color: "green", value: "7" },
      { color: "yellow", value: "skip" },
      { color: "wild", value: "wild" },
    ];

    // Act
    const playable = getPlayableCards(hand, top);

    // Assert
    expect(playable).toEqual([
      { color: "red", value: "9" },
      { color: "green", value: "7" },
      { color: "wild", value: "wild" },
    ]);
  });
});
