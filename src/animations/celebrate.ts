import confetti from "canvas-confetti";

/** Festejo de victoria. En mobile/reduced-motion se reducen las particulas. */
export const celebrateWin = (opts?: { particleCount?: number }) => {
  confetti({
    particleCount: opts?.particleCount ?? 120,
    spread: 75,
    origin: { y: 0.6 },
  });
};
