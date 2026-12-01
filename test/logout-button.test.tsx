import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as authApi from "../src/api/auth.api";
import { LogoutButton } from "../src/components/auth/LogoutButton";
import { useAuthStore } from "../src/store/auth.store";
import { useToastStore } from "../src/store/toast.store";
import { renderWithProviders } from "./test-utils";

vi.mock("../src/api/auth.api", () => ({
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  profile: vi.fn(),
}));

describe("LogoutButton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.getState().setSession("jwt-token", {
      username: "alice",
      email: "alice@example.com",
    });
  });

  it("espera la confirmacion del backend antes de limpiar la sesion", async () => {
    // Arrange
    const user = userEvent.setup();
    let resolved = false;
    vi.mocked(authApi.logout).mockImplementation(() => {
      resolved = true;
      return Promise.resolve({
        data: { message: "User logged out successfully" },
      } as Awaited<ReturnType<typeof authApi.logout>>);
    });
    renderWithProviders(<LogoutButton />);

    // Act
    await user.click(screen.getByRole("button", { name: "Cerrar sesion" }));

    // Assert
    await waitFor(() => expect(authApi.logout).toHaveBeenCalledTimes(1));
    expect(resolved).toBe(true);
    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("no limpia la sesion si el logout del backend falla", async () => {
    // Arrange: rechazo con forma desconocida -> mensaje generico (H37).
    const user = userEvent.setup();
    useToastStore.getState().clearToasts();
    vi.mocked(authApi.logout).mockRejectedValue({ code: "ERR_UNKNOWN" } as never);
    renderWithProviders(<LogoutButton />);

    // Act
    await user.click(screen.getByRole("button", { name: "Cerrar sesion" }));

    // Assert
    await waitFor(() => expect(authApi.logout).toHaveBeenCalledTimes(1));
    expect(useAuthStore.getState().token).toBe("jwt-token");
    expect(useToastStore.getState().toasts[0]?.message).toBe("Error inesperado.");
  });
});
