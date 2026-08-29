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
    gcTime: 0,
  });

export const useHand = (gameId: number | string) =>
  useQuery({
    queryKey: ["hand", gameId],
    queryFn: async () => (await gameStateApi.getHand(gameId)).data,
    gcTime: 0,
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
 * H38: expone el estado de error de /state para que la mesa no quede en un
 * Spinner infinito si la carga inicial falla.
 */
export const useHydrateGame = (gameId: number | string) => {
  const { data: state, isError, refetch } = useGameState(gameId);
  const { data: hand } = useHand(gameId);
  const { data: roster } = useRoster(gameId);

  const myUsername = useAuthStore((auth) => auth.user?.username);
  const hydrateFromState = useGameStore((s) => s.hydrateFromState);
  const setMyHand = useGameStore((s) => s.setMyHand);
  const setMyIdentity = useGameStore((s) => s.setMyIdentity);
  const setUsernameById = useGameStore((s) => s.setUsernameById);

  // Al cambiar de partida (p. ej. termina una y se entra a otra) se reinicia
  // el store: evita que queden cartas/estado de la partida anterior mientras
  // el /state de la nueva llega (cache cruzada entre partidas).
  useEffect(() => {
    const currentGame = useGameStore.getState().gameId;
    if (currentGame !== null && String(currentGame) !== String(gameId)) {
      useGameStore.getState().reset();
    }
    return () => {
      useGameStore.getState().reset();
    };
  }, [gameId]);

  useEffect(() => {
    if (!state) return;
    const store = useGameStore.getState();
    const sameGame = String(store.gameId) === String(state.game_id);
    // Guard anti-carrera SOLO dentro de la MISMA partida: si el snapshot de
    // /state llega despues de que un evento de socket ya avanzo la partida
    // (mas historial en vivo), se ignora para no retroceder currentPlayer/topCard.
    // Un snapshot de OTRA partida SIEMPRE hidrata (evita cache cruzada entre
    // partidas: al terminar una y entrar a otra, no quedan cartas viejas).
    if (sameGame && state.turn_history.length < store.turnHistory.length) return;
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

  // H38: la mesa decide como renderizar el fallo de /state (ErrorState + retry).
  return { stateError: isError, retryState: () => refetch() };
};
