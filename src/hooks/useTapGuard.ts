import { useCallback, useRef } from "react";

/**
 * Guard para taps accidentales (PLAN-FRONTEND §10): evita que un doble-tap
 * dispare la misma accion (robar, por ejemplo) dos veces.
 */
export const useTapGuard = (delay = 350) => {
  const lastTap = useRef(0);

  return useCallback(
    (fn: () => void) => {
      const now = Date.now();
      if (now - lastTap.current < delay) return;
      lastTap.current = now;
      fn();
    },
    [delay]
  );
};
