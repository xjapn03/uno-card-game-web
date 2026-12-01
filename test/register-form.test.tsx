import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as authApi from "../src/api/auth.api";
import { RegisterForm } from "../src/components/auth/RegisterForm";
import { useAuthStore } from "../src/store/auth.store";
import { renderWithProviders } from "./test-utils";

vi.mock("../src/api/auth.api", () => ({
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  profile: vi.fn(),
}));

describe("RegisterForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.getState().clear();
  });

  it("registra y luego inicia sesion automaticamente", async () => {
    // Arrange
    const user = userEvent.setup();
    vi.mocked(authApi.register).mockResolvedValue({
      data: { message: "User registered successfully" },
    } as Awaited<ReturnType<typeof authApi.register>>);
    vi.mocked(authApi.login).mockResolvedValue({
      data: { access_token: "jwt-token" },
    } as Awaited<ReturnType<typeof authApi.login>>);
    renderWithProviders(<RegisterForm />);

    // Act
    await user.type(screen.getByLabelText("Usuario"), "alice");
    await user.type(screen.getByLabelText("Email"), "alice@example.com");
    await user.type(screen.getByLabelText("Contrasena"), "12345678");
    await user.click(screen.getByRole("button", { name: "Registrarme" }));

    // Assert
    await waitFor(() => expect(authApi.register).toHaveBeenCalledTimes(1));
    expect(authApi.register).toHaveBeenCalledWith({
      username: "alice",
      email: "alice@example.com",
      password: "12345678",
    });
    expect(authApi.login).toHaveBeenCalledWith({ username: "alice", password: "12345678" });
    expect(useAuthStore.getState().token).toBe("jwt-token");
    expect(useAuthStore.getState().user?.email).toBe("alice@example.com");
  });

  it("muestra errores de validacion al enviar vacio", async () => {
    // Arrange
    const user = userEvent.setup();
    renderWithProviders(<RegisterForm />);

    // Act
    await user.click(screen.getByRole("button", { name: "Registrarme" }));

    // Assert
    expect(await screen.findByText("El nombre de usuario es obligatorio.")).toBeInTheDocument();
    expect(screen.getByText("El email debe ser un correo valido.")).toBeInTheDocument();
    expect(screen.getByText("La contrasena debe tener al menos 8 caracteres.")).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });
});
