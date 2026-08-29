import { useId } from "react";
import type { CardColor } from "../../types";
import { Modal } from "./Modal";

interface WildColorPickerProps {
  onConfirm: (color: CardColor) => void;
  onCancel?: () => void;
}

const COLORS: CardColor[] = ["red", "yellow", "green", "blue"];

const colorClasses: Record<CardColor, string> = {
  red: "bg-uno-red",
  yellow: "bg-uno-yellow",
  green: "bg-uno-green",
  blue: "bg-uno-blue",
  wild: "bg-uno-wild",
};

/**
 * Selector de color para jugar un comodin. El color elegido es UI-only: el
 * backend no lo persiste (ver card-play.validator.js) y la carta que se emite
 * es la wild real de la mano.
 */
export const WildColorPicker = ({ onConfirm, onCancel }: WildColorPickerProps) => {
  // H40: el titulo enlazado al dialogo (aria-labelledby).
  const titleId = useId();

  return (
    <Modal onClose={onCancel} labelledBy={titleId}>
      <h2 id={titleId} className="mb-4 text-lg font-bold text-white">
        Elige un color
      </h2>
      <div className="grid grid-cols-4 gap-3">
        {COLORS.map((color) => (
          <button
            key={color}
            type="button"
            data-testid={`color-${color}`}
            onClick={() => onConfirm(color)}
            aria-label={`Color ${color}`}
            className={`h-16 rounded-xl ${colorClasses[color]} ring-1 ring-white/30 transition-transform active:scale-95`}
          />
        ))}
      </div>
    </Modal>
  );
};
