import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as gamesApi from "../api/games.api";
import type { CreateGameFormValues } from "../validators/game.schema";

/** Lista de juegos del lobby (GET /games, publico). Polling para ver en
 * tiempo real las partidas nuevas creadas por otros (sin recargar).
 * H6: intervalo 10s (antes 3s) — el lobby no necesita frescura de 3s y
 * /api/games no pasa por la cache del servidor (cada poll es una consulta DB). */
export const useGames = () =>
  useQuery({
    queryKey: ["games"],
    queryFn: async () => (await gamesApi.listGames()).data,
    refetchInterval: 10_000,
  });

/**
 * Detalle de un juego por id (status, creatorId, maxPlayers).
 * Polling: la sala de espera necesita ver en tiempo real el cambio
 * waiting -> active cuando otro jugador inicia (sin esperar un reload).
 * H6: intervalo 5s (antes 3s) para reducir requests a la BD.
 */
export const useGame = (gameId: number | string | undefined) =>
  useQuery({
    queryKey: ["game", gameId],
    queryFn: async () => (await gamesApi.getGame(gameId!)).data,
    enabled: Boolean(gameId),
    refetchInterval: 5_000,
  });

/** Crea una partida; al terminar invalida la lista del lobby. */
export const useCreateGame = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateGameFormValues) => (await gamesApi.createGame(data)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["games"] });
    },
  });
};

/** Se une a una partida waiting; refresca lobby y roster. */
export const useJoinGame = (gameId: number | string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => (await gamesApi.joinGame(gameId)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["games"] });
      queryClient.invalidateQueries({ queryKey: ["players", gameId] });
    },
  });
};
