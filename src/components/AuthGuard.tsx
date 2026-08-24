import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/auth.store";

/**
 * Guard de rutas protegidas: sin token redirige a /login conservando el
 * intento original en `state.from` para volver tras autenticarse.
 */
export const AuthGuard = () => {
  const token = useAuthStore((state) => state.token);
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
};
