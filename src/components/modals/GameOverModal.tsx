import { Button } from "../ui/Button";
import { Modal } from "./Modal";

interface GameOverModalProps {
  winner: string | null;
  scores: Record<string, number> | null;
  onBackToLobby: () => void;
}

/**
 * Fin de partida: ganador + puntajes (de GET /state o del evento card-played).
 */
export const GameOverModal = ({ winner, scores, onBackToLobby }: GameOverModalProps) => (
  <Modal>
    <div className="text-center">
      <h2 className="text-2xl font-black text-white">Partida finalizada</h2>
      <p className="mt-2 text-lg font-semibold text-uno-yellow">Gano {winner ?? "-"}</p>
      {scores && (
        <ul className="mt-4 flex flex-col gap-1 text-sm text-slate-300">
          {Object.entries(scores).map(([name, score]) => (
            <li key={name} className="flex justify-between">
              <span>{name}</span>
              <span data-testid={`score-${name}`}>{score}</span>
            </li>
          ))}
        </ul>
      )}
      <Button onClick={onBackToLobby} className="mt-6 w-full">
        Volver al lobby
      </Button>
    </div>
  </Modal>
);
