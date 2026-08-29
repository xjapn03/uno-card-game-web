import { describe, expect, it } from "vitest";
import { getPlayableCards, isCardPlayable as clientRule } from "../src/game/card-play";
// H44: la regla del SERVIDOR (la autoridad real de la jugada) importada
// directamente del repo backend (hermano en CAPSTONE/). Si divergen, este
// test falla ANTES de que un jugador note la diferencia.
// @ts-expect-error: el backend es JS puro sin .d.ts (TS7016); el contrato se
// valida por el test mismo (misma firma que card-play.ts).
import { isCardPlayable as serverRule } from "../../UNO-capstone/src/validators/card-play.validator.js";
import type { Card, CardColor } from "../src/types";

const COLORS: CardColor[] = ["red", "blue", "green", "yellow"];
// as const: los literales calzan exactamente con el union CardValue.
const NUMBER_VALUES = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;
const ACTION_VALUES = ["skip", "reverse", "draw2"] as const;
const WILDS: Card[] = [
  { color: "wild", value: "wild" },
  { color: "wild", value: "wild4" },
];

/** Mazo completo como en el backend (54 cartas + 2 comodines = matriz real). */
const allCards: Card[] = [
  ...COLORS.flatMap((color) =>
    [...NUMBER_VALUES, ...ACTION_VALUES].map((value) => ({ color, value }))
  ),
  ...WILDS,
];

const ACTIVE_COLORS: (CardColor | null)[] = [...COLORS, null];

const cardKey = (card: Card) => `${card.color}:${card.value}`;

describe("paridad de reglas cliente/servidor (H44)", () => {
  it("isCardPlayable coincide en toda la matriz carta x superior x color activo", () => {
    // Act: barrido exhaustivo (62 cartas x 63 superiores x 5 colores activos).
    let checked = 0;
    let mismatches = 0;
    for (const card of allCards) {
      for (const topCard of [null, ...allCards]) {
        for (const activeColor of ACTIVE_COLORS) {
          checked += 1;
          const client = clientRule(card, topCard, activeColor);
          const server = serverRule(card, topCard, activeColor);
          if (client !== server && mismatches < 5) {
            mismatches += 1;
            // eslint-disable-next-line no-console
            console.error(
              `DIVERGENCIA: card=${cardKey(card)} top=${topCard ? cardKey(topCard) : "null"} active=${activeColor} cliente=${client} servidor=${server}`
            );
          }
        }
      }
    }

    // Assert
    // 54 cartas x 55 superiores (null + 54) x 5 colores activos = 14.850 casos.
    expect(checked).toBe(14_850);
    expect(mismatches).toBe(0);
  });

  it("getPlayableCards (cliente) filtra igual que la regla del servidor", () => {
    // Act: la mano completa filtrada por cada superior/color activo.
    for (const topCard of [null, ...allCards]) {
      for (const activeColor of ACTIVE_COLORS) {
        const expected = allCards
          .filter((card) => serverRule(card, topCard, activeColor))
          .map(cardKey)
          .sort();
        const actual = getPlayableCards(allCards, topCard, activeColor)
          .map(cardKey)
          .sort();

        // Assert
        expect(actual).toEqual(expected);
      }
    }
  });
});
