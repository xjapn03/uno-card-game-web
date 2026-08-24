import { http } from "./http";
import type {
  Card,
  ChallengeUnoResponse,
  CreateGameRequest,
  CreateGameResponse,
  DealRequest,
  DealResponse,
  DrawCardResponse,
  Game,
  MessageResponse,
  PlayCardResponse,
} from "../types";

export const listGames = () => http.get<Game[]>("/games");

/**
 * Detalle de un juego. `cacheBust` salta la cache GET del backend (memoize):
 * la sala de espera necesita ver el cambio waiting -> active tras /start.
 */
export const getGame = (gameId: number | string, opts?: { cacheBust?: boolean }) =>
  http.get<Game>(`/games/${gameId}${opts?.cacheBust ? `?_t=${Date.now()}` : ""}`);

export const createGame = (data: CreateGameRequest) =>
  http.post<CreateGameResponse>("/games", data);

export const joinGame = (gameId: number | string) =>
  http.post<MessageResponse>(`/games/${gameId}/join`);

export const setPlayerReady = (gameId: number | string) =>
  http.post<MessageResponse>(`/games/${gameId}/ready`);

export const startGame = (gameId: number | string) =>
  http.post<MessageResponse>(`/games/${gameId}/start`);

export const leaveGame = (gameId: number | string) =>
  http.post<MessageResponse>(`/games/${gameId}/leave`);

export const endGame = (gameId: number | string) =>
  http.post<MessageResponse>(`/games/${gameId}/end`);

export const dealCards = (gameId: number | string, options?: DealRequest) =>
  http.post<DealResponse>(`/games/${gameId}/deal`, options ?? {});

export const playCard = (gameId: number | string, card: Card) =>
  http.post<PlayCardResponse>(`/games/${gameId}/play`, card);

export const drawCard = (gameId: number | string) =>
  http.post<DrawCardResponse>(`/games/${gameId}/draw`);

export const sayUno = (gameId: number | string) =>
  http.post<MessageResponse>(`/games/${gameId}/uno`);

export const challengeUno = (gameId: number | string, challengedUserId: number) =>
  http.post<ChallengeUnoResponse>(`/games/${gameId}/challenge-uno`, { challengedUserId });
