import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "../src/validators/auth.schema";

describe("registerSchema (mismas reglas que el backend)", () => {
  it("acepta datos validos", () => {
    // Arrange
    const data = {
      username: "alice",
      email: "alice@example.com",
      password: "supersecreto",
    };

    // Act
    const result = registerSchema.safeParse(data);

    // Assert
    expect(result.success).toBe(true);
  });

  it("rechaza username vacio y de menos de 3 caracteres", () => {
    // Arrange
    const short = registerSchema.safeParse({
      username: "ab",
      email: "alice@example.com",
      password: "supersecreto",
    });
    const empty = registerSchema.safeParse({
      username: "",
      email: "alice@example.com",
      password: "supersecreto",
    });

    // Act
    const shortIssues = short.success ? [] : short.error.issues.map((i) => i.message);
    const emptyIssues = empty.success ? [] : empty.error.issues.map((i) => i.message);

    // Assert
    expect(short.success).toBe(false);
    expect(shortIssues).toContain("El nombre de usuario debe tener al menos 3 caracteres.");
    expect(empty.success).toBe(false);
    expect(emptyIssues).toContain("El nombre de usuario es obligatorio.");
  });

  it("rechaza un email invalido", () => {
    // Arrange
    const result = registerSchema.safeParse({
      username: "alice",
      email: "no-es-un-email",
      password: "supersecreto",
    });

    // Act
    const issues = result.success ? [] : result.error.issues.map((i) => i.message);

    // Assert
    expect(result.success).toBe(false);
    expect(issues).toContain("El email debe ser un correo valido.");
  });

  it("rechaza una contrasena de menos de 8 caracteres", () => {
    // Arrange
    const result = registerSchema.safeParse({
      username: "alice",
      email: "alice@example.com",
      password: "1234567",
    });

    // Act
    const issues = result.success ? [] : result.error.issues.map((i) => i.message);

    // Assert
    expect(result.success).toBe(false);
    expect(issues).toContain("La contrasena debe tener al menos 8 caracteres.");
  });
});

describe("loginSchema (mismas reglas que el backend)", () => {
  it("acepta username y password", () => {
    // Arrange
    const data = { username: "alice", password: "12345678" };

    // Act
    const result = loginSchema.safeParse(data);

    // Assert
    expect(result.success).toBe(true);
  });

  it("rechaza campos vacios", () => {
    // Arrange
    const result = loginSchema.safeParse({ username: "", password: "" });

    // Act
    const issues = result.success ? [] : result.error.issues.map((i) => i.message);

    // Assert
    expect(result.success).toBe(false);
    expect(issues).toContain("El nombre de usuario es obligatorio.");
    expect(issues).toContain("La contrasena es obligatoria.");
  });
});
