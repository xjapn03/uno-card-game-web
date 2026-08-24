import { useParams } from "react-router-dom";
import { useGame } from "../hooks/useGames";
import { usePlayers } from "../hooks/useWaitingRoom";
import { useAuthStore } from "../store/auth.store";
import { Spinner } from "../components/ui/Spinner";
import { PlayerRoster } from "../components/waiting/PlayerRoster";
import { ReadyToggle } from "../components/waiting/ReadyToggle";
import { StartButton } from "../components/waiting/StartButton";
import { LeaveButton } from "../components/waiting/LeaveButton";
import { DealButton } from "../components/waiting/DealButton";

/**
 * Sala de espera de una partida:
 * - status "waiting": roster + marcarse listo + iniciar (creador) + abandonar.
 * - status "active": repartir cartas (deal) y pasar a la mesa.
 * - status "finished": aviso y vuelta al lobby.
 */
export default function WaitingRoomPage() {
  const { id } = useParams<{ id: string }>();
  const gameId = id!;
  const { data: game, isLoading } = useGame(gameId);
  const { data: playersData } = usePlayers(gameId);
  const myUsername = useAuthStore((state) => state.user?.username);

  const players = playersData?.players ?? [];
  const me = players.find((player) => player.user === myUsername);
  const isCreator = Boolean(game && me && game.creatorId === me.user_id);

  if (isLoading || !game) {
    return <Spinner label="Cargando sala..." />;
  }

  const statusLabel =
    game.status === "waiting"
      ? "Esperando jugadores"
      : game.status === "active"
        ? "En curso"
        : "Finalizada";

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 px-4 py-6">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-black text-white">{game.title}</h1>
          <p className="text-sm text-slate-400">
            {statusLabel} · {players.length}/{game.maxPlayers} jugadores
          </p>
        </div>
        <LeaveButton gameId={gameId} />
      </header>

      <section className="rounded-2xl bg-slate-900 p-6 ring-1 ring-slate-700">
        <h2 className="mb-4 font-semibold text-slate-200">Jugadores</h2>
        <PlayerRoster gameId={gameId} />
      </section>

      {game.status === "waiting" && (
        <section className="flex flex-col items-center gap-3 rounded-2xl bg-slate-900 p-6 ring-1 ring-slate-700">
          <ReadyToggle gameId={gameId} />
          {isCreator ? (
            <StartButton gameId={gameId} />
          ) : (
            <p className="text-sm text-slate-400">
              Esperando a que el creador inicie la partida...
            </p>
          )}
        </section>
      )}

      {game.status === "active" && (
        <section className="flex flex-col items-center gap-3 rounded-2xl bg-slate-900 p-6 ring-1 ring-slate-700">
          <p className="text-sm text-uno-green">El juego comenzo. Reparte las cartas.</p>
          <DealButton gameId={gameId} />
        </section>
      )}

      {game.status === "finished" && (
        <section className="rounded-2xl bg-slate-900 p-6 text-center ring-1 ring-slate-700">
          <p className="text-sm text-slate-400">La partida termino. Vuelve al lobby.</p>
        </section>
      )}
    </main>
  );
}
