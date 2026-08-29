import { io, type Socket } from "socket.io-client";
import type { ClientToServerEvents, ServerToClientEvents } from "../types";
import { useAuthStore } from "../store/auth.store";

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/**
 * Instancia unica de socket.io-client (4.8.x, misma version mayor que el
 * servidor). La conexion exige el token en el handshake (`{ auth: { token } }`),
 * igual que documenta el backend (Req. 12).
 *
 * `autoConnect: false` para que el ciclo de vida lo controle `useGameSocket`
 * (feature de socket-integration): conectar al montar GamePage, re-emitir
 * "join" en cada reconexion y desconectar al desmontar.
 */
let socket: GameSocket | null = null;

// H53: sin VITE_SOCKET_URL (p. ej. el build de Docker detras de nginx) se
// conecta al MISMO origen que sirve la SPA: nginx proxya /socket.io al
// backend. Asi no hay IPs hardcodeadas ni CORS en produccion. En desarrollo
// local (Vite :5173 -> backend :3000) el .env define VITE_SOCKET_URL.
// Exportada para tests de regresion (H53: sin IPs fijas en el build).
export const buildUrl = (): string | undefined => {
  const configured = import.meta.env.VITE_SOCKET_URL;
  return configured ? configured : undefined;
};

export const getSocket = (): GameSocket => {
  if (!socket) {
    // H53: io(undefined) conecta al mismo origen del documento; en produccion
    // nginx (mismo contenedor) proxya /socket.io hacia el backend.
    socket = io(buildUrl(), {
      auth: { token: useAuthStore.getState().token },
      autoConnect: false,
      // Websocket-first (con fallback a polling): evita el upgrade
      // polling->websocket que puede fallar tras un reverse proxy.
      transports: ["websocket", "polling"],
    });
  }
  return socket;
};

export const connectSocket = (): GameSocket => getSocket().connect();

export const disconnectSocket = (): void => {
  if (socket) socket.disconnect();
};

export const resetSocket = (): void => {
  if (socket) socket.disconnect();
  socket = null;
};
