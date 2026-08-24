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
    queryFn: async () => (await gameStateApi.getPlayers(gameId)).data,
    refetchInterval: 3000,
  });

/**
 * Detecta si la partida activa ya fue REPARTIDA (existe estado en memoria).
 * `dealt` = true cuando GET /state trae top_card (repartida); cuando no esta
 * repartida, /state solo trae { game_id, state }. Polling solo cuando enabled.
 */
export const useGameDealt = (gameId: number | string, enabled: boolean) =>
  useQuery({
    queryKey: ["game-dealt", gameId],
    queryFn: async () => (await gameStateApi.getGameState(gameId)).data,
    enabled,
    refetchInterval: enabled ? 3000 : false,
    select: (state) => state.top_card != null,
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
