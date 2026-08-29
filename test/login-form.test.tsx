import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as authApi from "../src/api/auth.api";
import { LoginForm } from "../src/components/auth/LoginForm";
import { useAuthStore } from "../src/store/auth.store";
import { renderWithProviders } from "./test-utils";

vi.mock("../src/api/auth.api", () => ({
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  profile: vi.fn(),
}));

describe("LoginForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.getState().clear();
  });

  it("muestra errores de validacion al enviar vacio", async () => {
    // Arrange
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />);

    // Act
    await user.click(screen.getByRole("button", { name: "Iniciar sesion" }));

    // Assert
    expect(await screen.findByText("El nombre de usuario es obligatorio.")).toBeInTheDocument();
    expect(screen.getByText("La contrasena es obligatoria.")).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it("envia el payload y guarda el token al tener credenciales validas", async () => {
    // Arrange
    const user = userEvent.setup();
    vi.mocked(authApi.login).mockResolvedValue({
      data: { access_token: "jwt-token" },
    } as Awaited<ReturnType<typeof authApi.login>>);
    renderWithProviders(<LoginForm />);

    // Act
    await user.type(screen.getByLabelText("Usuario"), "alice");
    await user.type(screen.getByLabelText("Contrasena"), "12345678");
    await user.click(screen.getByRole("button", { name: "Iniciar sesion" }));

    // Assert
    await waitFor(() => expect(authApi.login).toHaveBeenCalledTimes(1));
    expect(authApi.login).toHaveBeenCalledWith({ username: "alice", password: "12345678" });
    expect(useAuthStore.getState().token).toBe("jwt-token");
  });

  it("muestra un mensaje generico para errores desconocidos", async () => {
    // Arrange: un rechazo que NO es AxiosError ni Error (forma desconocida)
    // cae al fallback generico (H37 preserva solo los Error con mensaje).
    const user = userEvent.setup();
    vi.mocked(authApi.login).mockRejectedValue("boom" as never);
    renderWithProviders(<LoginForm />);

    // Act
    await user.type(screen.getByLabelText("Usuario"), "alice");
    await user.type(screen.getByLabelText("Contrasena"), "12345678");
    await user.click(screen.getByRole("button", { name: "Iniciar sesion" }));

    // Assert
    expect(await screen.findByText("Error inesperado.")).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
  });
});
