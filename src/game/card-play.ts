import type { Card, CardColor } from "../types";

/**
 * Regla UNO en cliente, espejo de `card-play.validator.js` del backend.
 * SOLO es feedback visual (resaltar jugables): la autoridad de la jugada
 * sigue siendo el backend.
 *
 * - Comodin (wild/wild4) siempre jugable.
 * - Sin carta superior -> cualquier carta.
 * - Sobre un comodin en la pila -> solo el color activo elegido (o comodin);
 *   sin color activo, cualquier carta.
 * - Si no: coincide por color o por numero/simbolo.
 */
export const isCardPlayable = (
  card: Card,
  topCard: Card | null,
  activeColor?: CardColor | null
): boolean => {
  if (card.color === "wild") return true;
  if (!topCard) return true;
  if (topCard.color === "wild") {
    return activeColor ? card.color === activeColor : true;
  }
  return card.color === topCard.color || card.value === topCard.value;
};

export const getPlayableCards = (
  hand: Card[],
  topCard: Card | null,
  activeColor?: CardColor | null
): Card[] => hand.filter((card) => isCardPlayable(card, topCard, activeColor));
