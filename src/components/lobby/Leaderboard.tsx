import { useQuery } from "@tanstack/react-query";
import { getLeaderboard } from "../../api/stats.api";
import { Trophy, Medal } from "lucide-react";
import { Spinner } from "../ui/Spinner";

export const Leaderboard = () => {
  const { data: leaderboard, isLoading, isError } = useQuery({
    queryKey: ["leaderboard"],
    queryFn: async () => (await getLeaderboard()).data,
  });

  if (isLoading) {
    return <Spinner label="Cargando tabla de posiciones..." />;
  }

  if (isError || !leaderboard) {
    return null;
  }

  if (leaderboard.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-center shadow-lg">
        <Trophy className="mb-2 size-10 text-slate-700" />
        <h2 className="text-lg font-bold text-slate-300">Tabla de Posiciones</h2>
        <p className="text-sm text-slate-500">Todavía no hay jugadores registrados.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl sm:p-6">
      <div className="mb-6 flex items-center gap-3">
        <Trophy className="size-6 text-uno-yellow" />
        <h2 className="text-xl font-bold text-slate-100">Top Jugadores Globales</h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-800/50 text-xs uppercase text-slate-400">
            <tr>
              <th className="rounded-tl-lg px-4 py-3">Rank</th>
              <th className="px-4 py-3">Jugador</th>
              <th className="px-4 py-3 text-center">Puntaje Total</th>
              <th className="px-4 py-3 text-center">Victorias</th>
              <th className="rounded-tr-lg px-4 py-3 text-center">Partidas</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {leaderboard.map((entry, index) => {
              let RankIcon = null;
              if (index === 0) RankIcon = <Medal className="size-5 text-yellow-400" />;
              else if (index === 1) RankIcon = <Medal className="size-5 text-slate-300" />;
              else if (index === 2) RankIcon = <Medal className="size-5 text-amber-600" />;

              return (
                <tr key={entry.userId} className="transition-colors hover:bg-slate-800/30">
                  <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-400">
                    <div className="flex items-center gap-2">
                      {RankIcon}
                      <span className={RankIcon ? "w-4 text-center" : "w-4 text-center"}>
                        {index + 1}
                      </span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-200">
                    {entry.username}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-center text-uno-green font-bold">
                    {entry.totalScore}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-center text-uno-blue">
                    {entry.gamesWon}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-center text-slate-400">
                    {entry.gamesPlayed}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
