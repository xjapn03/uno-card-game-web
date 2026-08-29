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

// H43: matchMedia en navegadores reales — el evento "change" solo dispara
// cuando el breakpoint CRUZA el limite, no en cada pixel de resize (evita
// re-render de toda la mano al aparecer scrollbars, etc.). jsdom no tiene
// matchMedia: se conserva el fallback innerWidth + resize para los tests.
const WIDE_QUERY = "(min-width: 1024px)";
const COMFORTABLE_QUERY = "(min-width: 640px)";

const readTier = (): HandTier => {
  if (typeof window === "undefined") return "wide";
  if (typeof window.matchMedia === "function") {
    if (window.matchMedia(WIDE_QUERY).matches) return "wide";
    if (window.matchMedia(COMFORTABLE_QUERY).matches) return "comfortable";
    return "compact";
  }
  return window.innerWidth < 640 ? "compact" : window.innerWidth < 1024 ? "comfortable" : "wide";
};

/**
 * Calculo responsive de la mano (PLAN-FRONTEND §9.1):
 * - compact  (< 640px): cartas mas pequenas, solapadas y scroll lineal.
 * - comfortable (>= 640px): cartas con espacio, scroll lineal.
 * - wide (>= 1024px): abanico con curvatura real (rotacion por indice).
 */
export const useResponsiveHand = (total = 0): ResponsiveHand => {
  const [tier, setTier] = useState<HandTier>(readTier);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") {
      // jsdom (tests): fallback al comportamiento anterior (innerWidth).
      const onResize = () => setTier(readTier());
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }
    // H43: matchMedia — solo re-renderiza cuando el breakpoint cambia.
    const wide = window.matchMedia(WIDE_QUERY);
    const comfortable = window.matchMedia(COMFORTABLE_QUERY);
    const onChange = () => setTier(readTier());
    wide.addEventListener("change", onChange);
    comfortable.addEventListener("change", onChange);
    return () => {
      wide.removeEventListener("change", onChange);
      comfortable.removeEventListener("change", onChange);
    };
  }, []);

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
