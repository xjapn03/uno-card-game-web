import { afterEach, describe, expect, it, vi } from "vitest";
import { buildUrl } from "../src/sockets/socket";

// H53 — regresion: la URL del socket NUNCA debe ser una IP fija del host.
// Con VITE_SOCKET_URL sin definir (build de Docker detras de nginx), el
// cliente conecta al MISMO origen (undefined) y nginx proxya /socket.io.
describe("socket.buildUrl (H53: sin IPs hardcodeadas)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("sin VITE_SOCKET_URL devuelve undefined (mismo origen via nginx)", () => {
    // Arrange: sin variable -> el cliente usa el origen que lo sirve.
    vi.stubEnv("VITE_SOCKET_URL", "");

    // Act / Assert
    expect(buildUrl()).toBeUndefined();
  });

  it("con VITE_SOCKET_URL definida devuelve esa URL (dev local sin proxy)", () => {
    // Arrange
    vi.stubEnv("VITE_SOCKET_URL", "http://localhost:3000");

    // Act / Assert
    expect(buildUrl()).toBe("http://localhost:3000");
  });

  it("una URL vacia tambien cae al mismo origen (sin IP fija)", () => {
    // Arrange: el Dockerfile define ARG VITE_SOCKET_URL= (vacio)
    vi.stubEnv("VITE_SOCKET_URL", "");

    // Act / Assert
    expect(buildUrl()).toBeUndefined();
  });
});
