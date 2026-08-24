import { isCardPlayable } from "../../game/card-play";
import { useResponsiveHand } from "../../hooks/useResponsiveHand";
import type { Card as UnoCard } from "../../types";
import { Card } from "./Card";

interface PlayerHandProps {
  hand: UnoCard[];
  topCard: UnoCard | null;
  isMyTurn: boolean;
  selectedIndex?: number | null;
  onSelectCard: (card: UnoCard, index: number) => void;
}

/**
 * Mi mano responsive (PLAN-FRONTEND §9.1):
 * - compact (<640px): cartas pequenas solapadas + scroll tactil.
 * - comfortable (>=640px): cartas con espacio.
 * - wide (>=1024px): abanico con rotacion por indice (curvatura real).
 * Las jugables se resaltan; las demas se atenuan. En touch, tocar una carta
 * la SELECCIONA (doble confirmacion, §9.2) y la carta elegida se resalta.
 */
export const PlayerHand = ({
  hand,
  topCard,
  isMyTurn,
  selectedIndex,
  onSelectCard,
}: PlayerHandProps) => {
  const { cardWidth, cardHeight, overlap, rotate, offsetY, tier } =
    useResponsiveHand(hand.length);

  return (
    <div
      data-testid="player-hand"
      className={`flex gap-2 overflow-x-auto px-safe pb-3 ${
        tier === "wide" ? "justify-center" : ""
      }`}
    >
      {hand.map((card, index) => {
        const playable = isMyTurn && isCardPlayable(card, topCard);
        const dimmed = !isCardPlayable(card, topCard);
        return (
          <Card
            key={`${card.color}-${card.value}-${index}`}
            card={card}
            playable={playable}
            dimmed={dimmed}
            selected={selectedIndex === index}
            onClick={playable ? () => onSelectCard(card, index) : undefined}
            style={{
              width: cardWidth,
              height: cardHeight,
              marginRight: index < hand.length - 1 ? -overlap : undefined,
              transform:
                tier === "wide"
                  ? `rotate(${rotate(index, hand.length)}deg) translateY(${offsetY(
                      index,
                      hand.length
                    )}px)`
                  : undefined,
            }}
          />
        );
      })}
      {hand.length === 0 && (
        <p className="w-full py-6 text-center text-sm text-slate-400">Sin cartas en la mano</p>
      )}
    </div>
  );
};
