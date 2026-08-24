import { describe, expect, it } from "vitest";
import { createGameSchema } from "../src/validators/game.schema";

describe("createGameSchema (mismas reglas que el backend)", () => {
  it("acepta un titulo y maxPlayers entero >= 2", () => {
    // Arrange
    const data = { title: "Partida del sabado", maxPlayers: 4 };

    // Act
    const result = createGameSchema.safeParse(data);

    // Assert
    expect(result.success).toBe(true);
  });

  it("acepta maxPlayers como string numerico (input de formulario)", () => {
    // Arrange
    const data = { title: "Partida", maxPlayers: "4" };

    // Act
    const result = createGameSchema.safeParse(data);

    // Assert
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.maxPlayers).toBe(4);
  });

  it("rechaza un titulo vacio", () => {
    // Arrange
    const result = createGameSchema.safeParse({ title: "", maxPlayers: 4 });

    // Act
    const issues = result.success ? [] : result.error.issues.map((i) => i.message);

    // Assert
    expect(result.success).toBe(false);
    expect(issues).toContain("El titulo es obligatorio.");
  });

  it("rechaza maxPlayers menor a 2", () => {
    // Arrange
    const result = createGameSchema.safeParse({ title: "Partida", maxPlayers: 1 });

    // Act
    const issues = result.success ? [] : result.error.issues.map((i) => i.message);

    // Assert
    expect(result.success).toBe(false);
    expect(issues).toContain(
      "El numero maximo de jugadores debe ser un entero mayor o igual a 2."
    );
  });

  it("rechaza maxPlayers no entero", () => {
    // Arrange
    const result = createGameSchema.safeParse({ title: "Partida", maxPlayers: 2.5 });

    // Act
    const issues = result.success ? [] : result.error.issues.map((i) => i.message);

    // Assert
    expect(result.success).toBe(false);
    expect(issues).toContain(
      "El numero maximo de jugadores debe ser un entero mayor o igual a 2."
    );
  });
});
