import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as gamesApi from "../api/games.api";
import * as gameStateApi from "../api/game-state.api";

/**
 * Hooks de la sala de espera.
 *
 * usePlayers hace polling (refetchInterval 3s) mientras la sala esta montada;
 * se desactiva al desmontar. El polling es temporal: el feature
 * fe-socket-integration lo reemplazara por eventos de socket en la mesa.
 */
export const usePlayers = (gameId: number | string) =>
  useQuery({
    queryKey: ["players", gameId],
    queryFn: async () => (await gameStateApi.getPlayers(gameId, { cacheBust: true })).data,
    refetchInterval: 3000,
  });

export const useSetReady = (gameId: number | string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => (await gamesApi.setPlayerReady(gameId)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["players", gameId] });
    },
  });
};

export const useStartGame = (gameId: number | string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => (await gamesApi.startGame(gameId)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["game", gameId] });
      queryClient.invalidateQueries({ queryKey: ["players", gameId] });
    },
  });
};

export const useLeaveGame = (gameId: number | string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => (await gamesApi.leaveGame(gameId)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["games"] });
    },
  });
};

export const useDealCards = (gameId: number | string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => (await gamesApi.dealCards(gameId)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["game", gameId] });
    },
  });
};
