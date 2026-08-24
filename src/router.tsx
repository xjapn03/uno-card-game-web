import { lazy, Suspense, type ReactNode } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { AuthGuard } from "./components/AuthGuard";
import { Spinner } from "./components/ui/Spinner";

// Code-splitting por ruta: GamePage (que incluye GSAP y la logica de mesa)
// no se carga hasta navegar ahi (PLAN-FRONTEND §10).
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const LobbyPage = lazy(() => import("./pages/LobbyPage"));
const WaitingRoomPage = lazy(() => import("./pages/WaitingRoomPage"));
const GamePage = lazy(() => import("./pages/GamePage"));

const withSuspense = (node: ReactNode) => (
  <Suspense fallback={<Spinner label="Cargando..." />}>{node}</Suspense>
);

export const router = createBrowserRouter([
  { path: "/login", element: withSuspense(<LoginPage />) },
  { path: "/register", element: withSuspense(<RegisterPage />) },
  {
    element: <AuthGuard />,
    children: [
      { path: "/", element: withSuspense(<LobbyPage />) },
      { path: "/games/:id", element: withSuspense(<WaitingRoomPage />) },
      { path: "/games/:id/table", element: withSuspense(<GamePage />) },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);
