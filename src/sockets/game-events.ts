import { useGameStore } from "../store/game.store";
import type {
  CardDrawnPayload,
  CardPlayedPayload,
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

export const onSocketError = (payload: SocketErrorPayload) => {
  // TODO(fe-error-handling-and-toasts): toast con payload.errors y revertir
  // cualquier actualizacion optimista (§6.4).
  void payload;
};
