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

/**
 * Roster de jugadores. `cacheBust` agrega un query unico para saltarse la
 * cache GET del backend (memoize + ETag): la sala de espera necesita datos
 * frescos tras /ready y /start, que hoy no invalidan la cache.
 */
export const getPlayers = (gameId: number | string, opts?: { cacheBust?: boolean }) =>
  http.get<PlayersResponse>(
    `/games/${gameId}/players${opts?.cacheBust ? `?_t=${Date.now()}` : ""}`
  );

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
