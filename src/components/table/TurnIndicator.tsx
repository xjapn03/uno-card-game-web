interface TurnIndicatorProps {
  currentPlayer: string | null;
  isMyTurn: boolean;
  direction: 1 | -1;
}

/**
 * Indicador de turno (quien juega) y direccion (horario/antihorario).
 */
export const TurnIndicator = ({ currentPlayer, isMyTurn, direction }: TurnIndicatorProps) => (
  <div
    data-testid="turn-indicator"
    className="flex items-center gap-2 rounded-full bg-slate-900 px-4 py-1.5 text-sm text-slate-200 ring-1 ring-slate-700"
  >
    <span
      data-testid="direction-icon"
      aria-label={direction === 1 ? "Sentido horario" : "Sentido antihorario"}
      className="text-base leading-none"
    >
      {direction === 1 ? "↻" : "↺"}
    </span>
    <span className="font-semibold">{isMyTurn ? "Tu turno" : `Turno de ${currentPlayer ?? "-"}`}</span>
  </div>
);
