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

const buildUrl = () =>
  import.meta.env.VITE_SOCKET_URL ?? "http://localhost:3000";

export const getSocket = (): GameSocket => {
  if (!socket) {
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
