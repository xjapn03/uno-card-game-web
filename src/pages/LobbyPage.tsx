import { useAuthStore } from "../store/auth.store";
import { Avatar } from "../components/ui/Avatar";
import { LogoutButton } from "../components/auth/LogoutButton";
import { GamesList } from "../components/lobby/GamesList";
import { CreateGameForm } from "../components/lobby/CreateGameForm";
import { Leaderboard } from "../components/lobby/Leaderboard";

export default function LobbyPage() {
  const user = useAuthStore((state) => state.user);

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-black text-white">Sala de partidas</h1>
        <div className="flex items-center gap-3">
          {user && (
            <div className="flex items-center gap-2 text-sm text-slate-300">
              <Avatar name={user.username} size="sm" />
              <span className="hidden sm:inline">{user.username}</span>
            </div>
          )}
          <LogoutButton />
        </div>
      </header>

      <section className="flex flex-col gap-4">
        <h2 className="font-semibold text-slate-200">Partidas disponibles</h2>
        <GamesList />
      </section>

      <section className="rounded-2xl bg-slate-900 p-6 ring-1 ring-slate-700">
        <h2 className="mb-4 font-semibold text-slate-200">Crear partida</h2>
        <CreateGameForm />
      </section>

      <section className="mt-4">
        <Leaderboard />
      </section>
    </main>
  );
}
