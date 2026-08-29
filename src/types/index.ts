/**
 * Tipos del contrato REST/WebSocket del backend UNO-capstone.
 *
 * Verificados contra `UNO-capstone/src` (routes, controllers, services y
 * sockets) el 2026-08-24. NUNCA inventar un campo aqui: si el backend no lo
 * devuelve, no debe existir en estos tipos.
 */

// ---------------------------------------------------------------------------
// Cartas
// ---------------------------------------------------------------------------

export type CardColor = "red" | "yellow" | "green" | "blue" | "wild";

export type CardValue =
  | "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"
  | "skip"
  | "reverse"
  | "draw2"
  | "wild"
  | "wild4";

export interface Card {
  color: CardColor;
  value: CardValue;
}

// ---------------------------------------------------------------------------
// Autenticacion (GET/POST /api/auth)
// ---------------------------------------------------------------------------

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
}

export interface ProfileResponse {
  username: string;
  email: string;
}

export interface MessageResponse {
  message: string;
}

export interface ErrorResponse {
  errors: string[];
}

// ---------------------------------------------------------------------------
// Juegos / sesiones (CRUD + sesiones /api/games)
// ---------------------------------------------------------------------------

export type GameStatus = "waiting" | "active" | "finished";

export interface Game {
  id: number;
  title: string;
  status: GameStatus;
  maxPlayers: number;
  creatorId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateGameRequest {
  title: string;
  maxPlayers: number;
}

export interface CreateGameResponse {
  message: string;
  game_id: number;
}

export interface DealRequest {
  cardsPerPlayer?: number;
}

export interface DealResponse {
  message: string;
  players_dealt: number;
  cards_per_player: number;
}

export interface PlayCardRequest extends Card {}

export interface PlayCardResponse {
  message: string;
  game_over?: boolean;
  winner?: number;
  score?: number;
}

export interface DrawCardResponse {
  message: string;
  card: Card;
}

export interface ChallengeUnoRequest {
  challengedUserId: number;
}

export interface ChallengeUnoResponse {
  message: string;
  challenged: number;
  penalty_cards: number;
}

// ---------------------------------------------------------------------------
// Game State (lectura publica /api/games/:id/...)
// ---------------------------------------------------------------------------

export interface PlayerInfo {
  cards: number;
  uno_called: boolean;
}

export type TurnEntry = PlayTurnEntry | DrawTurnEntry | ChallengeTurnEntry;

export interface PlayTurnEntry {
  type: "play";
  userId: number;
  card: Card;
  at: string;
}

export interface DrawTurnEntry {
  type: "draw";
  userId: number;
  /** H25: el historial publico no expone la carta robada (campo omitido). */
  card?: Card;
  at: string;
}

export interface ChallengeTurnEntry {
  type: "challenge";
  challengerId: number;
  challengedUserId: number;
  cards: Card[];
  at: string;
}

export interface GameState {
  game_id: number;
  state: GameStatus;
  current_player: string | null;
  direction: 1 | -1;
  players: Record<string, PlayerInfo>;
  top_card: Card | null;
  deck_remaining: number;
  turn_history: TurnEntry[];
  winner: string | null;
  scores: Record<string, number> | null;
  active_color: CardColor | null;
}

/**
 * Ajuste de integracion con el backend (rama feature/fe-players-roster):
 * GET /games/:id/players devuelve [{ user_id, user, is_ready }] en lugar de
 * [usernames]. La sala de espera usa is_ready; el boton "Desafiar" usa
 * user_id; el historial usa user_id para mapear a username.
 */
export interface PlayerRef {
  user_id: number;
  user: string;
  is_ready: boolean;
}

export interface PlayersResponse {
  game_id: number;
  players: PlayerRef[];
}

export interface CurrentPlayerResponse {
  game_id: number;
  current_player: string | null;
}

export interface TopCardResponse {
  game_id: number;
  top_card: Card | null;
}

export interface ScoresResponse {
  game_id: number;
  scores: Record<string, number>;
}

export interface HandResponse {
  game_id: number;
  user_id: number;
  count: number;
  hand: Card[];
}

export interface HistoryResponse {
  game_id: number;
  turn_history: TurnEntry[];
}

// ---------------------------------------------------------------------------
// WebSocket (Req. 12) — eventos socket.io-client 4.8.x
// ---------------------------------------------------------------------------

export interface JoinedPayload {
  game_id: number;
  user: string;
}

export interface PlayerJoinedPayload {
  user_id: number;
  user: string;
}

/**
 * Estado publico resultante de una accion de juego, enriquecido por el
 * backend (`withTurnInfo` en game.socket.js, branch fe-socket-state-payloads).
 * Permite sincronizar turno/direccion/mazo en vivo sin polling a /state.
 */
export interface TurnInfoPayload {
  current_player: string | null;
  direction: 1 | -1;
  deck_remaining: number;
  cards: number;
  /** Color activo tras un comodin (lo define el backend). */
  active_color?: CardColor | null;
}

export interface CardsDealtPayload extends TurnInfoPayload {
  message: string;
  players_dealt: number;
  cards_per_player: number;
  user: string;
}

export interface CardPlayedPayload extends TurnInfoPayload {
  user_id: number;
  user: string;
  card: Card;
  message: string;
  game_over?: boolean;
  winner?: number;
  score?: number;
  /** Penalidad draw2/wild4: jugador afectado (robo de cartas) + su conteo. */
  penalty?: { user_id: number; card_count: number };
}

export interface CardDrawnPayload extends TurnInfoPayload {
  user_id: number;
  user: string;
  message: string;
  /**
   * H25: la carta robada NO viaja en el broadcast de sala (un rival no debe
   * conocerla). La mano propia se recibe en privado via "hand-updated".
   */
}

export interface UnoSaidPayload {
  user_id: number;
  user: string;
  message: string;
}

export interface UnoChallengedPayload extends TurnInfoPayload {
  user_id: number;
  user: string;
  message: string;
  challenged: number;
  penalty_cards: number;
}

/**
 * Evento de abandono de partida. Si quedaron <2 jugadores, el payload trae
 * game_over: true. Desde H31 un abandono NO deja ganador (winner ausente):
 * la partida simplemente termina sin score.
 */
export interface PlayerLeftPayload extends TurnInfoPayload {
  user_id: number;
  user: string;
  message: string;
  game_over?: boolean;
  winner?: number;
  score?: number;
}

export interface SocketErrorPayload {
  statusCode: number;
  errors: string[];
}

/** Evento PRIVADO: la mano real del jugador afectado tras una penalidad. */
export interface HandUpdatedPayload {
  game_id: number | string;
  hand: Card[];
}

/**
 * Ultimo evento de socket aplicado al store (para disparar animaciones de la
 * mesa: cada reducer lo registra y el hook de animaciones reacciona).
 */
export type GameSocketEvent =
  | { name: "player-joined"; payload: PlayerJoinedPayload }
  | { name: "card-played"; payload: CardPlayedPayload }
  | { name: "card-drawn"; payload: CardDrawnPayload }
  | { name: "uno-said"; payload: UnoSaidPayload }
  | { name: "uno-challenged"; payload: UnoChallengedPayload }
  | { name: "player-left"; payload: PlayerLeftPayload };

export interface ServerToClientEvents {
  joined: (payload: JoinedPayload) => void;
  "player-joined": (payload: PlayerJoinedPayload) => void;
  "cards-dealt": (payload: CardsDealtPayload) => void;
  "card-played": (payload: CardPlayedPayload) => void;
  "card-drawn": (payload: CardDrawnPayload) => void;
  "uno-said": (payload: UnoSaidPayload) => void;
  "uno-challenged": (payload: UnoChallengedPayload) => void;
  "player-left": (payload: PlayerLeftPayload) => void;
  "hand-updated": (payload: HandUpdatedPayload) => void;
  error: (payload: SocketErrorPayload) => void;
}

export interface ClientToServerEvents {
  join: (gameId: number | string) => void;
  deal: (payload: { gameId: number | string; options?: DealRequest }) => void;
  // H37: play-card y draw-card aceptan un ACK opcional (mismo contrato que
  // leave): el servidor confirma aceptacion/rechazo por callback.
  "play-card": (
    payload: { gameId: number | string; card: Card; chosenColor?: CardColor },
    ack?: (result: { success: boolean; statusCode?: number; errors?: string[] }) => void
  ) => void;
  "draw-card": (
    gameId: number | string,
    ack?: (result: { success: boolean; statusCode?: number; errors?: string[] }) => void
  ) => void;
  "say-uno": (gameId: number | string) => void;
  "challenge-uno": (payload: ChallengeUnoRequest & { gameId: number | string }) => void;
  leave: (
    gameId: number | string,
    ack?: (result: { success: boolean; statusCode?: number; errors?: string[] }) => void
  ) => void;
}
