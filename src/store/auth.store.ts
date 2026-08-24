import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AuthUser {
  username: string;
  email: string;
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  setSession: (token: string, user: AuthUser | null) => void;
  setUser: (user: AuthUser) => void;
  clear: () => void;
}

/**
 * Store de autenticacion (Zustand + persistencia en localStorage).
 *
 * Seguridad (ver PLAN-FRONTEND §3): el token se guarda en memoria y se
 * persiste SOLO para sobrevivir a un refresh. La llamada HTTP de logout
 * (blacklist del jti) la hace el feature de auth ANTES de invocar clear();
 * aqui no vive logica de red para evitar ciclos de import con api/http.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setSession: (token, user) => set({ token, user }),
      setUser: (user) => set({ user }),
      clear: () => set({ token: null, user: null }),
    }),
    {
      name: "uno-auth",
    }
  )
);
