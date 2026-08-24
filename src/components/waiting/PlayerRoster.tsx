import { Check } from "lucide-react";
import { usePlayers } from "../../hooks/useWaitingRoom";
import { useAuthStore } from "../../store/auth.store";
import { Avatar } from "../ui/Avatar";
import { Spinner } from "../ui/Spinner";

interface PlayerRosterProps {
  gameId: number | string;
}

/**
 * Lista de jugadores de la sala con su estado de listo (is_ready).
 * El jugador autenticado se marca "(tu)". Nunca expone cartas ajenas.
 */
export const PlayerRoster = ({ gameId }: PlayerRosterProps) => {
  const { data, isLoading } = usePlayers(gameId);
  const myUsername = useAuthStore((state) => state.user?.username);

  if (isLoading) {
    return <Spinner label="Cargando jugadores..." />;
  }

  const players = data?.players ?? [];

  if (players.length === 0) {
    return <p className="text-sm text-slate-400">Aun no hay jugadores en la sala.</p>;
  }

  return (
    <ul className="flex flex-col gap-2">
      {players.map((player) => {
        const isMe = player.user === myUsername;
        return (
          <li
            key={player.user_id}
            className="flex items-center justify-between gap-3 rounded-xl bg-slate-800/60 px-4 py-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={player.user} size="sm" />
              <span className="truncate text-sm font-medium text-slate-100">
                {player.user}
                {isMe && <span className="ml-1 text-xs text-slate-400">(tu)</span>}
              </span>
            </div>
            {player.is_ready ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-uno-green/20 px-3 py-1 text-xs font-semibold text-uno-green">
                <Check className="size-3.5" aria-hidden="true" />
                Listo
              </span>
            ) : (
              <span className="rounded-full bg-slate-700 px-3 py-1 text-xs font-medium text-slate-300">
                No listo
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
};
