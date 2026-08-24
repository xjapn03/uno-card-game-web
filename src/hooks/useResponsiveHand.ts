import { useEffect, useState } from "react";

export type HandTier = "compact" | "comfortable" | "wide";

export interface ResponsiveHand {
  tier: HandTier;
  /** Tamano de cada carta en px. */
  cardWidth: number;
  cardHeight: number;
  /** Solapamiento horizontal entre cartas (compact) en px. */
  overlap: number;
  /** Rotacion en grados de la carta en el abanico (wide). */
  rotate: (index: number, total: number) => number;
  /** Desplazamiento vertical del abanico (wide) en px. */
  offsetY: (index: number, total: number) => number;
}

/**
 * Calculo responsive de la mano (PLAN-FRONTEND §9.1):
 * - compact  (< 640px): cartas mas pequenas, solapadas y scroll lineal.
 * - comfortable (>= 640px): cartas con espacio, scroll lineal.
 * - wide (>= 1024px): abanico con curvatura real (rotacion por indice).
 * Usa window.innerWidth + evento resize (matchMedia no existe en jsdom).
 */
export const useResponsiveHand = (total = 0): ResponsiveHand => {
  const [width, setWidth] = useState(() =>
    typeof window === "undefined" ? 1024 : window.innerWidth
  );

  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const tier: HandTier = width < 640 ? "compact" : width < 1024 ? "comfortable" : "wide";

  if (tier === "compact") {
    return {
      tier,
      cardWidth: 64,
      cardHeight: 92,
      overlap: 26,
      rotate: () => 0,
      offsetY: () => 0,
    };
  }

  if (tier === "comfortable") {
    return {
      tier,
      cardWidth: 80,
      cardHeight: 112,
      overlap: 0,
      rotate: () => 0,
      offsetY: () => 0,
    };
  }

  const angle = total <= 1 ? 0 : Math.min(4, 40 / total);
  return {
    tier,
    cardWidth: 80,
    cardHeight: 112,
    overlap: 0,
    rotate: (index, n) => (index - (n - 1) / 2) * angle,
    offsetY: (index, n) => Math.abs(index - (n - 1) / 2) * 6,
  };
};
