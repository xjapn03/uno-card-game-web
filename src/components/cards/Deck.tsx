interface DeckProps {
  count: number;
  disabled?: boolean;
  onDraw: () => void;
}

/**
 * Mazo: dorso + conteo restante. Solo se puede robar cuando es mi turno y no
 * tengo cartas jugables (el backend valida lo mismo; aqui es solo habilitacion).
 */
export const Deck = ({ count, disabled, onDraw }: DeckProps) => (
  <button
    type="button"
    data-testid="deck-back"
    onClick={onDraw}
    disabled={disabled}
    className="relative flex h-28 w-20 shrink-0 items-center justify-center rounded-xl bg-slate-700 ring-1 ring-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
  >
    <div className="h-16 w-12 rounded-lg bg-slate-600/60" />
    <span
      data-testid="deck-count"
      className="absolute -right-2 -top-2 rounded-full bg-slate-900 px-2 py-0.5 text-xs font-bold text-slate-100 ring-1 ring-slate-600"
    >
      {count}
    </span>
  </button>
);
