interface DeckProps {
  count: number;
  disabled?: boolean;
  onDraw: () => void;
}

/**
 * Mazo: dorso + conteo restante. Solo se puede robar cuando es mi turno y no
 * tengo cartas jugables (el backend valida lo mismo; aqui es solo habilitacion).
 * Cuando esta habilitado se muestra la etiqueta "ROBAR" como affordance.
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
    {!disabled && (
      <span
        data-testid="deck-draw-hint"
        className="absolute -bottom-6 left-1/2 -translate-x-1/2 animate-pulse whitespace-nowrap rounded-full bg-uno-yellow px-2 py-0.5 text-[10px] font-black text-slate-900"
      >
        R O B A R
      </span>
    )}
  </button>
);
