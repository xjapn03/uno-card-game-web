import type { CSSProperties } from "react";
import { cardLabel } from "../../game/card-label";
import type { Card as UnoCard, CardColor } from "../../types";

interface CardProps {
  card?: UnoCard;
  faceDown?: boolean;
  playable?: boolean;
  dimmed?: boolean;
  selected?: boolean;
  onClick?: () => void;
  className?: string;
  /** Override responsive de tamano/rotacion (useResponsiveHand). */
  style?: CSSProperties;
}

const colorClasses: Record<CardColor, string> = {
  red: "bg-uno-red",
  yellow: "bg-uno-yellow",
  green: "bg-uno-green",
  blue: "bg-uno-blue",
  wild: "bg-uno-wild",
};

const textClasses: Record<CardColor, string> = {
  red: "text-white",
  yellow: "text-slate-900",
  green: "text-white",
  blue: "text-white",
  wild: "text-white",
};

// H41: nombre del color en espanol para el aria-label (la carta no puede
// depender solo del color visual: lectores de pantalla y daltonicos).
const colorNames: Record<CardColor, string> = {
  red: "rojo",
  yellow: "amarillo",
  green: "verde",
  blue: "azul",
  wild: "comodin",
};

/**
 * Carta UNO. `faceDown` (o sin `card`) dibuja el dorso. `playable`/`dimmed`
 * dan feedback visual (la autoridad de la jugada sigue siendo el backend).
 */
export const Card = ({
  card,
  faceDown,
  playable,
  dimmed,
  selected,
  onClick,
  className = "",
  style,
}: CardProps) => {
  if (faceDown || !card) {
    return (
      <div
        data-testid="card-back"
        style={style}
        className={`flex h-28 w-20 shrink-0 items-center justify-center rounded-xl bg-slate-700 ring-1 ring-slate-500 ${className}`}
      >
        <div className="h-16 w-12 rounded-lg bg-slate-600/60" />
      </div>
    );
  }

  const label = cardLabel(card.value);

  return (
    <button
      type="button"
      data-testid={`card-${card.color}-${card.value}`}
      onClick={onClick}
      disabled={!onClick}
      style={style}
      aria-label={`${label} ${colorNames[card.color]}`}
      className={`relative flex h-28 w-20 shrink-0 items-center justify-center rounded-xl border-b-4 p-1.5 transition-transform ${colorClasses[card.color]} ${textClasses[card.color]} ${
        dimmed ? "opacity-40" : ""
      } ${playable ? "ring-2 ring-white" : ""} ${
        selected ? "ring-4 ring-uno-yellow" : ""
      } ${onClick ? "cursor-pointer active:scale-95" : ""} ${className}`}
    >
      <span className="absolute left-1.5 top-1 text-lg font-black leading-none">{label}</span>
      <span className="flex h-full w-full items-center justify-center rounded-lg bg-white/20">
        <span className="text-3xl font-black">{label}</span>
      </span>
    </button>
  );
};
