import { describe, expect, it, beforeEach } from "vitest";
import { useAuthStore } from "../src/store/auth.store";

describe("auth.store", () => {
  beforeEach(() => {
    useAuthStore.getState().clear();
  });

  it("persiste el token y el usuario con setSession", () => {
    // Arrange
    const user = { username: "alice", email: "alice@example.com" };

    // Act
    useAuthStore.getState().setSession("jwt-token", user);

    // Assert
    const state = useAuthStore.getState();
    expect(state.token).toBe("jwt-token");
    expect(state.user).toEqual(user);
  });

  it("limpia la sesion con clear", () => {
    // Arrange
    useAuthStore.getState().setSession("jwt-token", {
      username: "alice",
      email: "alice@example.com",
    });

    // Act
    useAuthStore.getState().clear();

    // Assert
    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
  });
});
