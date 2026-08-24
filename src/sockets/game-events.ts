import type {
  CardPlayedPayload,
  CardsDealtPayload,
  CardDrawnPayload,
  PlayerJoinedPayload,
  SocketErrorPayload,
  UnoSaidPayload,
  UnoChallengedPayload,
} from "../types";

/**
 * Mapa de eventos servidor -> cliente (Req. 12) a las acciones del store.
 *
 * ESQUELETO: la suscripcion real se implementa en
 * `feature/fe-socket-integration` (useGameSocket). Aqui solo se tipa el
 * contrato y se documenta que actualiza cada evento, para que el feature
 * no tenga que re-descubrir los payloads.
 *
 * Reglas de integracion verificadas contra el backend:
 *  - "cards-dealt" NO trae el estado -> tras recibirlo hay que refetchear
 *    GET /state + GET /hand para hidratar la mesa.
 *  - "card-drawn" se emite al ROOM completo con la `card` -> el cliente solo
 *    debe revelar la carta al user_id propio; los demas solo ven el conteo.
 *  - "card-played" trae `game_over/winner/score` cuando la partida termina.
 */
export const gameEventHandlers = {
  "player-joined": (payload: PlayerJoinedPayload) => {
    // TODO(fe-socket-integration): sumar al roster usernameById y players.
    void payload;
  },
  "cards-dealt": (payload: CardsDealtPayload) => {
    // TODO(fe-socket-integration): refetch /state + /hand, disparar animacion.
    void payload;
  },
  "card-played": (payload: CardPlayedPayload) => {
    // TODO(fe-socket-integration): topCard, turno, historial, ganador.
    void payload;
  },
  "card-drawn": (payload: CardDrawnPayload) => {
    // TODO(fe-socket-integration): conteo del jugador, mazo restante.
    void payload;
  },
  "uno-said": (payload: UnoSaidPayload) => {
    // TODO(fe-socket-integration): marcar unoCalled del jugador.
    void payload;
  },
  "uno-challenged": (payload: UnoChallengedPayload) => {
    // TODO(fe-socket-integration): resultado del desafio + penalidad.
    void payload;
  },
  error: (payload: SocketErrorPayload) => {
    // TODO(fe-error-handling-and-toasts): toast + revertir optimismo.
    void payload;
  },
} as const;
