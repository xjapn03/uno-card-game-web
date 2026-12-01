import type { Card as UnoCard, CardColor } from "../../types";
import { Card } from "./Card";

interface DiscardPileProps {
  topCard: UnoCard | null;
  activeColor?: CardColor | null;
}

const haloClasses: Record<CardColor, string> = {
  red: "bg-uno-red",
  yellow: "bg-uno-yellow",
  green: "bg-uno-green",
  blue: "bg-uno-blue",
  wild: "bg-uno-wild",
};

/**
 * Pila de descarte. Tras un comodin muestra un halo del color elegido (que el
 * backend no persiste; es UI-only, ver card-play.validator.js).
 */
export const DiscardPile = ({ topCard, activeColor }: DiscardPileProps) => (
  <div data-testid="discard-pile" className="relative flex h-32 w-24 items-center justify-center">
    {activeColor && (
      <div
        data-testid="discard-halo"
        className={`absolute inset-0 rounded-2xl ${haloClasses[activeColor]} opacity-30`}
      />
    )}
    {topCard ? (
      <Card card={topCard} />
    ) : (
      <div
        data-testid="discard-empty"
        className="h-28 w-20 rounded-xl border-2 border-dashed border-slate-600"
      />
    )}
  </div>
);
