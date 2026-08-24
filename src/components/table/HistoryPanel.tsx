import { X } from "lucide-react";
import { cardLabel } from "../../game/card-label";
import type { CardColor, TurnEntry } from "../../types";

export const colorName = (color: CardColor): string => {
  switch (color) {
    case "red":
      return "rojo";
    case "yellow":
      return "amarillo";
    case "green":
      return "verde";
    case "blue":
      return "azul";
    case "wild":
      return "comodin";
  }
};

/** Describe una entrada del historial con nombres de usuario. */
export const historyLabel = (
  entry: TurnEntry,
  usernameById: Record<number, string>
): string => {
  const name = (id: number) => usernameById[id] ?? `jugador-${id}`;

  switch (entry.type) {
    case "play": {
      if (entry.card.color === "wild") {
        return `${name(entry.userId)} jugo un comodin`;
      }
      return `${name(entry.userId)} jugo un ${cardLabel(entry.card.value)} ${colorName(entry.card.color)}`;
    }
    case "draw":
      return `${name(entry.userId)} robo una carta`;
    case "challenge":
      return `${name(entry.challengerId)} desafio a ${name(entry.challengedUserId)}`;
  }
};

interface HistoryPanelProps {
  entries: TurnEntry[];
  usernameById: Record<number, string>;
  onClose: () => void;
}

/**
 * Panel de historial de la partida (PLAN-FRONTEND §7.1). Presentacional: el
 * posicionamiento (drawer en mobile / sidebar en desktop) lo decide GamePage.
 */
export const HistoryPanel = ({ entries, usernameById, onClose }: HistoryPanelProps) => (
  <div data-testid="history-panel" className="flex h-full flex-col">
    <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
      <h3 className="font-semibold text-slate-200">Historial</h3>
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar historial"
        className="rounded p-1 text-slate-400 transition-colors hover:text-slate-200"
      >
        <X className="size-5" aria-hidden="true" />
      </button>
    </div>
    <ul className="flex-1 space-y-1.5 overflow-y-auto px-4 py-3">
      {entries.length === 0 && (
        <li className="text-sm text-slate-500">Sin movimientos aun.</li>
      )}
      {entries.map((entry, index) => (
        <li key={index} className="text-sm text-slate-300">
          {historyLabel(entry, usernameById)}
        </li>
      ))}
    </ul>
  </div>
);
