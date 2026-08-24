import type { CardValue } from "../types";

/** Etiqueta corta para el frente de una carta UNO. */
export const cardLabel = (value: CardValue): string => {
  switch (value) {
    case "skip":
      return "S";
    case "reverse":
      return "R";
    case "draw2":
      return "+2";
    case "wild":
      return "W";
    case "wild4":
      return "+4";
    default:
      return value;
  }
};
