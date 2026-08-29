import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { useAuthStore } from "../store/auth.store";
import type { ErrorResponse } from "../types";

/**
 * Instancia base de Axios para consumir el backend REST.
 * - baseURL: VITE_API_URL (default http://localhost:3000/api).
 * - Interceptor de request: agrega `Authorization: Bearer <token>`.
 * - Interceptor de response: un 401 limpia la sesion local y redirige a login
 *   (el estado de partida en memoria del backend sobrevive; el usuario puede
 *   reconectar). Nunca se loguea el token.
 */
export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:3000/api",
  headers: { "Content-Type": "application/json" },
});

http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ErrorResponse>) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().clear();
      if (window.location.pathname !== "/login") {
        window.location.assign("/login");
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Normaliza un error de Axios al contrato del backend: { status, errors }.
 * El backend siempre responde `{ errors: string[] }` en errores 4xx/5xx.
 */
export const toApiError = (error: unknown): { status: number; errors: string[] } => {
  if (axios.isAxiosError<ErrorResponse>(error)) {
    return {
      status: error.response?.status ?? 0,
      errors: error.response?.data?.errors ?? ["Error de red o servidor no disponible."],
    };
  }
  // H37: los errores del socket llegan como Error con mensaje propio (ACK
  // rechazado o timeout); se preserva el mensaje en vez de un generico.
  if (error instanceof Error && error.message) {
    return { status: 0, errors: [error.message] };
  }
  return { status: 0, errors: ["Error inesperado."] };
};
