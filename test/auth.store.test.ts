import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { useAuthStore } from "../src/store/auth.store";

const STORAGE_KEY = "uno-auth";

describe("auth.store", () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.getState().clear();
  });

  afterEach(() => {
    localStorage.clear();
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

  it("guarda la sesion en localStorage para sobrevivir al refresh", () => {
    // Arrange
    const user = { username: "alice", email: "alice@example.com" };

    // Act
    useAuthStore.getState().setSession("jwt-token", user);

    // Assert
    const raw = localStorage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw ?? "{}").state).toMatchObject({ token: "jwt-token", user });
  });

  it("rehidrata la sesion desde localStorage", async () => {
    // Arrange
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        state: { token: "persisted-token", user: { username: "bob", email: "bob@example.com" } },
      })
    );

    // Act
    await useAuthStore.persist.rehydrate();

    // Assert
    expect(useAuthStore.getState().token).toBe("persisted-token");
    expect(useAuthStore.getState().user?.username).toBe("bob");
  });

  it("acepta una sesion sin usuario (login aun no carga profile)", () => {
    // Act
    useAuthStore.getState().setSession("jwt-token", null);

    // Assert
    expect(useAuthStore.getState().token).toBe("jwt-token");
    expect(useAuthStore.getState().user).toBeNull();
  });
});
