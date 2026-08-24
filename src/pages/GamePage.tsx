import { useParams } from "react-router-dom";
import { useGameSocket } from "../hooks/useGameSocket";
import { useHydrateGame } from "../hooks/useGameState";
import { useGameStore } from "../store/game.store";
import { Spinner } from "../components/ui/Spinner";

/**
 * Mesa de juego MINIMA (feature fe-socket-integration): conecta el socket,
 * hidrata /state + /hand y muestra datos basicos del store para validar el
 * pipeline end-to-end. La mesa completa (mano, mazo, descarte, animaciones)
 * se construye en feature/fe-game-table-ui y fe-gsap-animations.
 */
export default function GamePage() {
  const { id } = useParams<{ id: string }>();
  const gameId = id!;

  const { isConnected } = useGameSocket(gameId);
  useHydrateGame(gameId);

  const status = useGameStore((state) => state.status);
  const currentPlayer = useGameStore((state) => state.currentPlayer);
  const topCard = useGameStore((state) => state.topCard);
  const deckRemaining = useGameStore((state) => state.deckRemaining);
  const myHandSize = useGameStore((state) => state.myHand.length);
  const players = useGameStore((state) => state.players);

  if (!status) {
    return <Spinner label="Preparando la mesa..." />;
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-slate-950 px-4 py-6">
      <div className="fixed right-3 top-3 flex items-center gap-2 rounded-full bg-slate-900 px-3 py-1 text-xs text-slate-300 ring-1 ring-slate-700">
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${isConnected ? "bg-uno-green" : "bg-uno-yellow"}`}
        />
        {isConnected ? "Conectado" : "Reconectando..."}
      </div>

      <h1 className="text-2xl font-black text-white">Mesa de juego</h1>
      <p className="text-sm text-slate-300">
        Estado: <span data-testid="game-status">{status}</span> · Turno de{" "}
        <span className="font-semibold">{currentPlayer ?? "-"}</span> · Mazo:{" "}
        <span data-testid="deck-remaining">{deckRemaining}</span>
      </p>
      <p className="text-sm text-slate-400">
        Carta superior: <span data-testid="top-card">{topCard ? `${topCard.color} ${topCard.value}` : "-"}</span>{" "}
        · Tu mano: <span data-testid="my-hand-size">{myHandSize}</span> cartas
      </p>

      <section className="w-full max-w-sm rounded-2xl bg-slate-900 p-4 ring-1 ring-slate-700">
        <h2 className="mb-3 font-semibold text-slate-200">Jugadores</h2>
        <ul className="flex flex-col gap-2">
          {Object.entries(players).map(([name, seat]) => (
            <li key={name} className="flex justify-between text-sm text-slate-300">
              <span>
                {name}
                {seat.unoCalled && <span className="ml-2 text-xs text-uno-yellow">UNO</span>}
              </span>
              <span data-testid={`card-count-${name}`}>{seat.cardCount} cartas</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
