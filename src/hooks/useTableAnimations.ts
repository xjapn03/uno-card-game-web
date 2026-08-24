import { useEffect, useRef } from "react";
import * as anim from "../animations/table";
import { celebrateWin } from "../animations/celebrate";
import { prefersReducedMotion } from "../animations/accessibility";
import { useGameStore } from "../store/game.store";

export interface TableRefs {
  handRef: { current: HTMLElement | null };
  deckRef: { current: HTMLElement | null };
  discardRef: { current: HTMLElement | null };
  overlayRef: { current: HTMLElement | null };
  seatRefs: { current: Record<string, HTMLElement | null> };
  counterRefs: { current: Record<string, HTMLElement | null> };
  badgeRefs: { current: Record<string, HTMLElement | null> };
}

/** Clona un elemento en el overlay fijo y lo vuela de un rect a otro. */
const flyClone = (
  overlay: HTMLElement,
  fromEl: HTMLElement,
  toEl: HTMLElement,
  faceDown: boolean
) => {
  const from = fromEl.getBoundingClientRect();
  const to = toEl.getBoundingClientRect();
  const clone = document.createElement("div");
  clone.className = `pointer-events-none absolute ${
    faceDown ? "rounded-xl bg-slate-700 ring-1 ring-slate-500" : fromEl.className
  }`;
  clone.style.left = `${from.left}px`;
  clone.style.top = `${from.top}px`;
  clone.style.width = `${from.width}px`;
  clone.style.height = `${from.height}px`;
  overlay.appendChild(clone);
  anim.flyElement(clone, from, to, { onComplete: () => clone.remove() });
};

/**
 * Anima mi carta al jugarla (feedback optimista): clona la carta tocada y la
 * vuela hacia el descarte mientras el broadcast confirma la jugada.
 */
export const animateMyPlay = (
  overlay: HTMLElement,
  fromEl: HTMLElement,
  toEl: HTMLElement
) => {
  const from = fromEl.getBoundingClientRect();
  const to = toEl.getBoundingClientRect();
  const clone = fromEl.cloneNode(true) as HTMLElement;
  clone.className = `${fromEl.className} pointer-events-none absolute`;
  clone.style.left = `${from.left}px`;
  clone.style.top = `${from.top}px`;
  clone.style.width = `${from.width}px`;
  clone.style.height = `${from.height}px`;
  clone.removeAttribute("data-testid");
  overlay.appendChild(clone);
  anim.flyElement(clone, from, to, { onComplete: () => clone.remove() });
};

/**
 * Conecta los eventos del store (lastEvent, turno, estado) con las timelines
 * GSAP de la mesa. Respeto prefers-reduced-motion (no se corren trayectorias).
 */
export const useTableAnimations = (refs: TableRefs) => {
  const lastEvent = useGameStore((state) => state.lastEvent);
  const currentPlayer = useGameStore((state) => state.currentPlayer);
  const myUserId = useGameStore((state) => state.myUserId);
  const myUsername = useGameStore((state) => state.myUsername);
  const status = useGameStore((state) => state.status);

  const dealtRef = useRef(false);
  const pulseRef = useRef<gsap.core.Tween | null>(null);
  const reduced = prefersReducedMotion();

  // Pulso del jugador en turno (se reinicia al cambiar el turno).
  useEffect(() => {
    anim.killPulse(pulseRef.current);
    pulseRef.current = null;
    if (reduced) return;
    const el = currentPlayer ? refs.seatRefs.current[currentPlayer] : null;
    if (el && currentPlayer !== myUsername) {
      pulseRef.current = anim.pulseTurn(el);
    }
    return () => {
      anim.killPulse(pulseRef.current);
    };
  }, [currentPlayer, myUsername, reduced, refs.seatRefs]);

  // Reparto: primera vez que la mesa queda activa con cartas.
  useEffect(() => {
    if (reduced || dealtRef.current || status !== "active") return;
    const hand = refs.handRef.current;
    if (!hand) return;
    const cards = Array.from(hand.querySelectorAll("[data-testid^='card-']")) as HTMLElement[];
    if (cards.length > 0) {
      dealtRef.current = true;
      anim.animateDeal(cards);
    }
  }, [status, reduced, refs.handRef]);

  // Eventos de socket -> animaciones (las ajenas; mis jugadas ya se animaron
  // al hacer click via animateMyPlay).
  useEffect(() => {
    if (reduced || !lastEvent) return;
    const { name, payload } = lastEvent;

    if (name === "card-played") {
      if (payload.user_id !== myUserId) {
        const seatEl = refs.seatRefs.current[payload.user];
        const discardEl = refs.discardRef.current;
        if (seatEl && discardEl && refs.overlayRef.current) {
          flyClone(refs.overlayRef.current, seatEl, discardEl, true);
        }
      }
    } else if (name === "card-drawn") {
      if (payload.user_id === myUserId) {
        const deckEl = refs.deckRef.current;
        const handEl = refs.handRef.current;
        if (deckEl && handEl && refs.overlayRef.current) {
          flyClone(refs.overlayRef.current, deckEl, handEl, true);
        }
      } else {
        const counterEl = refs.counterRefs.current[payload.user];
        if (counterEl) anim.popCounter(counterEl);
      }
    } else if (name === "uno-said") {
      const badgeEl = refs.badgeRefs.current[payload.user];
      if (badgeEl) anim.popUnoBadge(badgeEl);
    } else if (name === "uno-challenged") {
      const challengedName = useGameStore.getState().usernameById[payload.challenged];
      const seatEl = challengedName ? refs.seatRefs.current[challengedName] : null;
      if (seatEl) anim.shakeSeat(seatEl);
    }
  }, [lastEvent, myUserId, reduced, refs]);

  // Fin de partida: confetti (menos particulas en reduced-motion).
  useEffect(() => {
    if (status === "finished") {
      celebrateWin({ particleCount: reduced ? 40 : 120 });
    }
  }, [status, reduced]);
};
