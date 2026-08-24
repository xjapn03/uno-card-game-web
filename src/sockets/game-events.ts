import { useGameStore } from "../store/game.store";
import { useToastStore } from "../store/toast.store";
import type {
  CardDrawnPayload,
  CardPlayedPayload,
  HandUpdatedPayload,
  PlayerJoinedPayload,
  SocketErrorPayload,
  UnoSaidPayload,
  UnoChallengedPayload,
} from "../types";

/**
 * Adaptadores de eventos servidor -> cliente a acciones del store
 * (PLAN-FRONTEND §5). Son funciones puras que leen el store via
 * useGameStore.getState(); la SUSCRIPCION real vive en useGameSocket.
 *
 * Reglas verificadas contra el backend:
 *  - "card-drawn" llega al room con la `card`: el store solo la agrega a la
 *    mano propia cuando user_id === myUserId (privacidad).
 *  - "card-played" trae game_over/winner/score cuando la partida termina.
 *  - Los payloads de cards-dealt/card-played/card-drawn/uno-challenged vienen
 *    enriquecidos con current_player/direction/deck_remaining/cards.
 */

export const applyPlayerJoined = (payload: PlayerJoinedPayload) => {
  useGameStore.getState().applyPlayerJoined(payload);
};

export const applyCardPlayed = (payload: CardPlayedPayload) => {
  useGameStore.getState().applyCardPlayed(payload);
};

export const applyCardDrawn = (payload: CardDrawnPayload) => {
  useGameStore.getState().applyCardDrawn(payload);
};

export const applyUnoSaid = (payload: UnoSaidPayload) => {
  useGameStore.getState().applyUnoSaid(payload);
};

export const applyUnoChallenged = (payload: UnoChallengedPayload) => {
  useGameStore.getState().applyUnoChallenged(payload);
};

export const applyHandUpdated = (payload: HandUpdatedPayload) => {
  useGameStore.getState().applyHandUpdated(payload);
};

export const onSocketError = (payload: SocketErrorPayload) => {
  // Errores de negocio (jugada invalida, fuera de turno, etc.): son mensajes
  // de dominio, no fallos de conexion. Se muestran como toast. El store no
  // cambio (no hubo broadcast), asi que no hay optimismo que revertir.
  const message = payload.errors.join(" ");
  useToastStore.getState().addError(message || "Error del servidor.");
};
