import { beforeEach, describe, expect, it, vi } from "vitest";
import { http } from "../src/api/http";
import { login, logout, profile, register } from "../src/api/auth.api";

vi.mock("../src/api/http", () => ({
  http: { get: vi.fn(), post: vi.fn() },
  toApiError: vi.fn(),
}));

describe("auth.api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("register hace POST a /auth/register con el body", () => {
    // Arrange
    const data = {
      username: "alice",
      email: "alice@example.com",
      password: "12345678",
    };

    // Act
    register(data);

    // Assert
    expect(http.post).toHaveBeenCalledTimes(1);
    expect(http.post).toHaveBeenCalledWith("/auth/register", data);
  });

  it("login hace POST a /auth/login con username y password", () => {
    // Arrange
    const data = { username: "alice", password: "12345678" };

    // Act
    login(data);

    // Assert
    expect(http.post).toHaveBeenCalledWith("/auth/login", data);
  });

  it("logout hace POST a /auth/logout sin body", () => {
    // Act
    logout();

    // Assert
    expect(http.post).toHaveBeenCalledWith("/auth/logout");
  });

  it("profile hace GET a /auth/profile", () => {
    // Act
    profile();

    // Assert
    expect(http.get).toHaveBeenCalledWith("/auth/profile");
  });
});
