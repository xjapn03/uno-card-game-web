import { isCardPlayable } from "../../game/card-play";
import type { Card as UnoCard } from "../../types";
import { Card } from "./Card";

interface PlayerHandProps {
  hand: UnoCard[];
  topCard: UnoCard | null;
  isMyTurn: boolean;
  onPlayCard: (card: UnoCard) => void;
}

/**
 * Mi mano en abanico horizontal con scroll tactil (PLAN-FRONTEND §7.1):
 * las cartas jugables (y es mi turno) se resaltan; las demas se atenuan.
 */
export const PlayerHand = ({ hand, topCard, isMyTurn, onPlayCard }: PlayerHandProps) => (
  <div data-testid="player-hand" className="flex gap-2 overflow-x-auto px-3 pb-3">
    {hand.map((card, index) => {
      const playable = isMyTurn && isCardPlayable(card, topCard);
      const dimmed = !isCardPlayable(card, topCard);
      return (
        <Card
          key={`${card.color}-${card.value}-${index}`}
          card={card}
          playable={playable}
          dimmed={dimmed}
          onClick={playable ? () => onPlayCard(card) : undefined}
        />
      );
    })}
    {hand.length === 0 && (
      <p className="w-full py-6 text-center text-sm text-slate-400">Sin cartas en la mano</p>
    )}
  </div>
);
