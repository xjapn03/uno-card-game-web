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

export const getGame = (gameId: number | string) => http.get<Game>(`/games/${gameId}`);

export const createGame = (data: CreateGameRequest) =>
  http.post<CreateGameResponse>("/games", data);

export const joinGame = (gameId: number | string) =>
  http.post<MessageResponse>(`/games/${gameId}/join`);

export const setPlayerReady = (gameId: number | string) =>
  http.post<MessageResponse>(`/games/${gameId}/ready`);

// H35: quitar el "listo" (POST /unready, mismo contrato que ready).
export const setPlayerUnready = (gameId: number | string) =>
  http.post<MessageResponse>(`/games/${gameId}/unready`);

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
