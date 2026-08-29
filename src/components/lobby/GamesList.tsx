import { Users } from "lucide-react";
import { useGames } from "../../hooks/useGames";
import type { Game } from "../../types";
import { ErrorState } from "../ui/ErrorState";
import { Spinner } from "../ui/Spinner";
import { JoinGameButton } from "./JoinGameButton";

/**
 * Lista de partidas disponibles (solo estado waiting, que es la que acepta
 * jugadores). Estado vacio con CTA; carga con skeleton/spinner.
 * H22: un fallo de red NO se muestra como "no hay partidas": estado de error
 * con reintento.
 */
export const GamesList = () => {
  const { data: games, isLoading, isError, refetch } = useGames();

  if (isLoading) {
    return <Spinner label="Cargando partidas..." />;
  }

  if (isError) {
    return (
      <ErrorState
        message="No se pudieron cargar las partidas."
        onRetry={() => refetch()}
      />
    );
  }

  const waitingGames = (games ?? []).filter(
    (game: Game) => game.status === "waiting"
  );

  if (waitingGames.length === 0) {
    return (
      <p className="rounded-2xl bg-slate-900 p-6 text-center text-sm text-slate-400 ring-1 ring-slate-700">
        Aun no hay partidas disponibles. Crea la primera.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {waitingGames.map((game) => (
        <li
          key={game.id}
          className="flex items-center justify-between gap-3 rounded-2xl bg-slate-900 p-4 ring-1 ring-slate-700"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-slate-300">
              <Users className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold text-slate-100">{game.title}</p>
              <p className="text-xs text-slate-400">Hasta {game.maxPlayers} jugadores</p>
            </div>
          </div>
          <JoinGameButton gameId={game.id} />
        </li>
      ))}
    </ul>
  );
};
