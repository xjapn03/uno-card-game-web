import { http } from "./http";
import type {
  CurrentPlayerResponse,
  GameState,
  HandResponse,
  HistoryResponse,
  PlayersResponse,
  ScoresResponse,
  TopCardResponse,
} from "../types";

export const getGameState = (gameId: number | string) =>
  http.get<GameState>(`/games/${gameId}/state`);

export const getPlayers = (gameId: number | string) =>
  http.get<PlayersResponse>(`/games/${gameId}/players`);

export const getCurrentPlayer = (gameId: number | string) =>
  http.get<CurrentPlayerResponse>(`/games/${gameId}/current-player`);

export const getTopCard = (gameId: number | string) =>
  http.get<TopCardResponse>(`/games/${gameId}/top-card`);

export const getScores = (gameId: number | string) =>
  http.get<ScoresResponse>(`/games/${gameId}/scores`);

export const getHand = (gameId: number | string) =>
  http.get<HandResponse>(`/games/${gameId}/hand`);

export const getHistory = (gameId: number | string) =>
  http.get<HistoryResponse>(`/games/${gameId}/history`);
