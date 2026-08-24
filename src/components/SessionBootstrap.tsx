import { useProfile } from "../hooks/useAuth";

/**
 * Al montar la app, si hay token persistido valida que siga vivo llamando
 * GET /auth/profile (PLAN-FRONTEND §3.1.4). Si el token esta vencido, el
 * interceptor 401 de http.ts limpia la sesion y redirige a /login.
 */
export const SessionBootstrap = () => {
  useProfile();
  return null;
};
