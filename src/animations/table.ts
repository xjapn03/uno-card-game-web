import gsap from "gsap";

/**
 * Timelines GSAP de la mesa (PLAN-FRONTEND §8.2). Funciones puras sobre DOM:
 * animan SOLO transform/opacity (GPU-friendly) y respetan la decision de
 * reduced-motion del llamador (que las acorta a un fade o no las corre).
 */

/** Pulso sutil y continuo del asiento del jugador en turno. */
export const pulseTurn = (el: HTMLElement) =>
  gsap.to(el, { scale: 1.04, duration: 0.7, repeat: -1, yoyo: true, ease: "sine.inOut" });

export const killPulse = (tween?: gsap.core.Tween | null) => tween?.kill();

/** Shake del asiento (penalidad de desafio). */
export const shakeSeat = (el: HTMLElement) =>
  gsap.fromTo(el, { x: 0 }, { x: 10, duration: 0.06, repeat: 5, yoyo: true, ease: "power1.inOut" });

/** Badge "UNO!" con escala elastica. */
export const popUnoBadge = (el: HTMLElement) =>
  gsap.fromTo(el, { scale: 0 }, { scale: 1, duration: 0.5, ease: "elastic.out(1, 0.4)" });

/** Pop del contador de cartas (robo de un rival). */
export const popCounter = (el: HTMLElement) =>
  gsap.fromTo(el, { scale: 1.5 }, { scale: 1, duration: 0.35, ease: "back.out(2)" });

/** Reparto: las cartas de la mano entran con stagger (como si se repartieran). */
export const animateDeal = (cards: HTMLElement[], onComplete?: () => void) =>
  gsap.fromTo(
    cards,
    { y: 70, opacity: 0, rotate: 8 },
    { y: 0, opacity: 1, rotate: 0, duration: 0.5, stagger: 0.06, ease: "back.out(1.7)", onComplete }
  );

/**
 * Vuela un elemento (carta clonada/dorso) desde un rect origen a uno destino.
 * Se anima el delta (transform), se agrega will-change durante el vuelo y se
 * limpia al terminar.
 */
export const flyElement = (
  el: HTMLElement,
  from: DOMRect,
  to: DOMRect,
  opts?: { duration?: number; rotation?: number; onComplete?: () => void }
) => {
  const duration = opts?.duration ?? 0.45;
  return gsap.fromTo(
    el,
    { x: 0, y: 0, rotation: 0, opacity: 1, willChange: "transform" },
    {
      x: to.left - from.left,
      y: to.top - from.top,
      rotation: opts?.rotation ?? 8,
      duration,
      ease: "power2.out",
      onComplete: () => {
        gsap.set(el, { willChange: "auto" });
        opts?.onComplete?.();
      },
    }
  );
};
