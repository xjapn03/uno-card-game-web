import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as authApi from "../api/auth.api";
import { useAuthStore } from "../store/auth.store";
import { resetSocket } from "../sockets/socket";
import type { LoginFormValues, RegisterFormValues } from "../validators/auth.schema";

/**
 * Hooks de autenticacion sobre TanStack Query.
 *
 * Reglas del plan (PLAN-FRONTEND §3.1):
 *  - Tras login solo se guarda el token; el usuario (username/email) lo
 *    completa GET /auth/profile (useProfile), que corre siempre que haya
 *    token (valida que siga vivo al arrancar la app).
 *  - En registro: POST /auth/register y luego POST /auth/login (auto-login);
 *    aqui el email SI se conoce del formulario.
 *  - Logout: se espera la confirmacion 200 del backend (blacklist del jti)
 *    ANTES de limpiar el estado local. Si la llamada falla, la sesion queda.
 */

export const useLogin = () => {
  const setSession = useAuthStore((state) => state.setSession);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: LoginFormValues) => {
      const response = await authApi.login(data);
      setSession(response.data.access_token, null);
      await queryClient.invalidateQueries({ queryKey: ["auth", "profile"] });
      return response.data;
    },
  });
};

export const useRegister = () => {
  const setSession = useAuthStore((state) => state.setSession);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: RegisterFormValues) => {
      await authApi.register(data);
      const response = await authApi.login({
        username: data.username,
        password: data.password,
      });
      setSession(response.data.access_token, {
        username: data.username,
        email: data.email,
      });
      await queryClient.invalidateQueries({ queryKey: ["auth", "profile"] });
      return response.data;
    },
  });
};

export const useLogout = () => {
  const clear = useAuthStore((state) => state.clear);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await authApi.logout();
      clear();
      queryClient.clear();
      resetSocket();
    },
  });
};

export const useProfile = () => {
  const token = useAuthStore((state) => state.token);
  const setUser = useAuthStore((state) => state.setUser);

  return useQuery({
    queryKey: ["auth", "profile"],
    queryFn: async () => {
      const response = await authApi.profile();
      setUser(response.data);
      return response.data;
    },
    enabled: Boolean(token),
    staleTime: 5 * 60 * 1000,
  });
};
