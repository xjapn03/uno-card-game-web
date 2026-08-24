import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import * as gameStateApi from "../api/game-state.api";
import { useAuthStore } from "../store/auth.store";
import { useGameStore } from "../store/game.store";

/**
 * Queries REST de "Game State" (fallback de carga inicial y reconexion).
 * Durante la partida en curso la fuente en vivo son los eventos de socket;
 * estas queries se re-ejecutan al invalidarlas (cards-dealt / reconexion).
 */

export const useGameState = (gameId: number | string) =>
  useQuery({
    queryKey: ["game-state", gameId],
    queryFn: async () => (await gameStateApi.getGameState(gameId)).data,
  });

export const useHand = (gameId: number | string) =>
  useQuery({
    queryKey: ["hand", gameId],
    queryFn: async () => (await gameStateApi.getHand(gameId)).data,
  });

export const useHistory = (gameId: number | string) =>
  useQuery({
    queryKey: ["history", gameId],
    queryFn: async () => (await gameStateApi.getHistory(gameId)).data,
  });

export const useScores = (gameId: number | string) =>
  useQuery({
    queryKey: ["scores", gameId],
    queryFn: async () => (await gameStateApi.getScores(gameId)).data,
  });

/**
 * Roster una sola vez al entrar a la mesa (sin polling): sirve para armar
 * usernameById (userId -> username), que el historial y "Desafiar" necesitan.
 */
export const useRoster = (gameId: number | string) =>
  useQuery({
    queryKey: ["roster", gameId],
    queryFn: async () => (await gameStateApi.getPlayers(gameId)).data,
    staleTime: 30_000,
  });

/**
 * Hidrata el game.store con el snapshot REST (/state + /hand + /players) la
 * primera vez que entramos (o al re-ejecutarse tras cards-dealt/reconexion).
 */
export const useHydrateGame = (gameId: number | string) => {
  const { data: state } = useGameState(gameId);
  const { data: hand } = useHand(gameId);
  const { data: roster } = useRoster(gameId);

  const myUsername = useAuthStore((auth) => auth.user?.username);
  const hydrateFromState = useGameStore((s) => s.hydrateFromState);
  const setMyHand = useGameStore((s) => s.setMyHand);
  const setMyIdentity = useGameStore((s) => s.setMyIdentity);
  const setUsernameById = useGameStore((s) => s.setUsernameById);

  useEffect(() => {
    if (!state) return;
    // Guard anti-carrera: si el snapshot de /state llega DESPUES de que un
    // evento de socket ya avanzo la partida (mas historial en vivo), se
    // ignora para no retroceder currentPlayer/topCard (PLAN-FRONTEND §6.1).
    const liveHistory = useGameStore.getState().turnHistory.length;
    if (state.turn_history.length < liveHistory) return;
    hydrateFromState(state);
  }, [state, hydrateFromState]);

  useEffect(() => {
    if (hand) {
      setMyHand(hand.hand);
      setMyIdentity(hand.user_id, myUsername ?? null);
    }
  }, [hand, myUsername, setMyHand, setMyIdentity]);

  useEffect(() => {
    if (roster) {
      setUsernameById(
        Object.fromEntries(roster.players.map((player) => [player.user_id, player.user]))
      );
    }
  }, [roster, setUsernameById]);
};
