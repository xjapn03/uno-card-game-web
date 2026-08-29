import { useMemo, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getSocket, connectSocket, resetSocket } from "../sockets/socket";
import * as gameEvents from "../sockets/game-events";
import { useAuthStore } from "../store/auth.store";
import type { Card, CardColor, DealRequest } from "../types";

export interface GameSocketActions {
  deal: (options?: DealRequest) => void;
  playCard: (card: Card, chosenColor?: CardColor) => void;
  drawCard: () => void;
  sayUno: () => void;
  challengeUno: (challengedUserId: number) => void;
  /**
   * Abandona la partida. Resuelve cuando el servidor CONFIRMA el leave (ACK)
   * o tras un timeout de seguridad (3s): asi la navegacion no pierde el
   * paquete al desmontar la mesa (H33).
   */
  leave: () => Promise<void>;
}

/**
 * Ciclo de vida de la conexion de socket en la mesa (PLAN-FRONTEND §5.1):
 *  - Conecta con el token del handshake ({ auth: { token } } en socket.ts).
 *  - Emite "join" en CADA "connect" (inicial y reconexiones). Es del CLIENTE:
 *    socket.join() del servidor no persiste entre reconexiones.
 *  - "cards-dealt" NO trae el estado -> invalida /state + /hand para que las
 *    queries rehidraten el store (useHydrateGame).
 *  - El resto de eventos actualizan el store via game-events.ts.
 *  - Al desmontar remueve listeners y desconecta.
 */
export const useGameSocket = (gameId: number | string) => {
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => {
      setIsConnected(true);
      socket.emit("join", gameId);
    };
    const onDisconnect = () => setIsConnected(false);
    const onReconnect = () => {
      // Reconexion: se pudieron perder eventos -> resincroniza /state + /hand.
      socket.emit("join", gameId);
      queryClient.invalidateQueries({ queryKey: ["game-state", gameId] });
      queryClient.invalidateQueries({ queryKey: ["hand", gameId] });
    };
    const onCardsDealt = () => {
      queryClient.invalidateQueries({ queryKey: ["game-state", gameId] });
      queryClient.invalidateQueries({ queryKey: ["hand", gameId] });
    };
    const onConnectError = (error: Error) => {
      // Token invalido/expirado en el handshake -> sesion limpia y a login
      // (igual que un 401 de REST, PLAN-FRONTEND §5.2).
      if (/invalido|expired|token/i.test(error?.message ?? "")) {
        useAuthStore.getState().clear();
        window.location.assign("/login");
      }
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    // "reconnect" es un evento reservado no tipado en socket.io-client v4.
    socket.on("reconnect" as never, onReconnect);
    socket.on("connect_error", onConnectError);
    socket.on("player-joined", gameEvents.applyPlayerJoined);
    socket.on("cards-dealt", onCardsDealt);
    socket.on("card-played", gameEvents.applyCardPlayed);
    socket.on("card-drawn", gameEvents.applyCardDrawn);
    socket.on("uno-said", gameEvents.applyUnoSaid);
    socket.on("uno-challenged", gameEvents.applyUnoChallenged);
    socket.on("player-left", gameEvents.applyPlayerLeft);
    socket.on("hand-updated", gameEvents.applyHandUpdated);
    socket.on("error", gameEvents.onSocketError);

    connectSocket();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("reconnect" as never, onReconnect);
      socket.off("connect_error", onConnectError);
      socket.off("player-joined", gameEvents.applyPlayerJoined);
      socket.off("cards-dealt", onCardsDealt);
      socket.off("card-played", gameEvents.applyCardPlayed);
      socket.off("card-drawn", gameEvents.applyCardDrawn);
      socket.off("uno-said", gameEvents.applyUnoSaid);
      socket.off("uno-challenged", gameEvents.applyUnoChallenged);
      socket.off("player-left", gameEvents.applyPlayerLeft);
      socket.off("hand-updated", gameEvents.applyHandUpdated);
      socket.off("error", gameEvents.onSocketError);
      // resetSocket (no solo disconnect) al desmontar la mesa: la proxima
      // partida crea un socket NUEVO (conexion + join limpios) y no queda en
      // la sala de la partida anterior (evita eventos viejos corrompiendo el
      // store de la nueva partida).
      resetSocket();
    };
  }, [gameId, queryClient]);

  const actions: GameSocketActions = useMemo(
    () => ({
      deal: (options) => getSocket().emit("deal", { gameId, options }),
      playCard: (card, chosenColor) =>
        getSocket().emit("play-card", { gameId, card, ...(chosenColor ? { chosenColor } : {}) }),
      drawCard: () => getSocket().emit("draw-card", gameId),
      sayUno: () => getSocket().emit("say-uno", gameId),
      challengeUno: (challengedUserId) =>
        getSocket().emit("challenge-uno", { gameId, challengedUserId }),
      leave: () =>
        // H33: el ACK del servidor confirma que el abandono se proceso antes
        // de navegar (el paquete no debe perderse al desmontar la mesa). Un
        // timeout de seguridad evita colgar la navegacion si la red esta caida.
        new Promise<void>((resolve) => {
          const socket = getSocket();
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve();
          };
          const timer = setTimeout(finish, 3000);
          socket.emit("leave", gameId, finish);
        }),
    }),
    [gameId]
  );

  return { isConnected, actions };
};
