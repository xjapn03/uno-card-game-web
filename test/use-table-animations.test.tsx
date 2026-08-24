import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import * as tableAnim from "../src/animations/table";
import { celebrateWin } from "../src/animations/celebrate";
import { useTableAnimations, type TableRefs } from "../src/hooks/useTableAnimations";
import { useGameStore } from "../src/store/game.store";
import type { CardPlayedPayload } from "../src/types";

vi.mock("../src/animations/table", () => ({
  pulseTurn: vi.fn(() => ({ kill: vi.fn() })),
  killPulse: vi.fn(),
  shakeSeat: vi.fn(),
  popUnoBadge: vi.fn(),
  popCounter: vi.fn(),
  animateDeal: vi.fn(),
  flyElement: vi.fn(),
}));

vi.mock("../src/animations/celebrate", () => ({ celebrateWin: vi.fn() }));

const seat = (name: string) => {
  const el = document.createElement("div");
  el.setAttribute("data-testid", `seat-${name}`);
  return el;
};

const buildRefs = (): TableRefs => {
  const refs: TableRefs = {
    handRef: { current: null },
    deckRef: { current: null },
    discardRef: { current: null },
    overlayRef: { current: null },
    seatRefs: { current: {} },
    counterRefs: { current: {} },
    badgeRefs: { current: {} },
  };
  const hand = document.createElement("div");
  const cardA = document.createElement("div");
  cardA.setAttribute("data-testid", "card-red-3");
  const cardB = document.createElement("div");
  cardB.setAttribute("data-testid", "card-blue-5");
  hand.append(cardA, cardB);
  refs.handRef.current = hand;
  refs.deckRef.current = document.createElement("button");
  refs.discardRef.current = document.createElement("div");
  refs.overlayRef.current = document.createElement("div");
  return refs;
};

describe("useTableAnimations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useGameStore.getState().reset();
    useGameStore.getState().setMyIdentity(1, "alice");
  });

  it("anima el reparto al primer hidratado con cartas", () => {
    // Arrange
    const refs = buildRefs();

    // Act
    renderHook(() => useTableAnimations(refs));
    act(() => useGameStore.getState().setStatus("active"));

    // Assert
    expect(tableAnim.animateDeal).toHaveBeenCalledWith(expect.any(Array));
  });

  it("vuela un dorso desde el asiento rival al descarte al jugar un rival", () => {
    // Arrange
    const refs = buildRefs();
    refs.seatRefs.current.bob = seat("bob");
    renderHook(() => useTableAnimations(refs));

    const payload: CardPlayedPayload = {
      user_id: 2,
      user: "bob",
      card: { color: "green", value: "7" },
      message: "ok",
      current_player: "alice",
      direction: 1,
      deck_remaining: 39,
      cards: 3,
    };

    // Act
    act(() => useGameStore.getState().applyCardPlayed(payload));

    // Assert
    expect(tableAnim.flyElement).toHaveBeenCalled();
    expect(refs.overlayRef.current?.children.length).toBe(1);
  });

  it("roba mi carta (dorso del mazo a la mano) cuando robo yo", () => {
    // Arrange
    const refs = buildRefs();
    renderHook(() => useTableAnimations(refs));

    // Act
    act(() => useGameStore.getState().applyCardDrawn({
      user_id: 1,
      user: "alice",
      message: "ok",
      card: { color: "red", value: "2" },
      current_player: "bob",
      direction: 1,
      deck_remaining: 39,
      cards: 4,
    }));

    // Assert
    expect(tableAnim.flyElement).toHaveBeenCalled();
  });

  it("hace pop al contador cuando roba un rival", () => {
    // Arrange
    const refs = buildRefs();
    const counter = document.createElement("span");
    counter.setAttribute("data-testid", "counter-bob");
    refs.counterRefs.current.bob = counter;
    renderHook(() => useTableAnimations(refs));

    // Act
    act(() => useGameStore.getState().applyCardDrawn({
      user_id: 2,
      user: "bob",
      message: "ok",
      card: { color: "green", value: "9" },
      current_player: "alice",
      direction: 1,
      deck_remaining: 39,
      cards: 5,
    }));

    // Assert
    expect(tableAnim.popCounter).toHaveBeenCalledWith(counter);
  });

  it("hace pop elastico al badge UNO", () => {
    // Arrange
    const refs = buildRefs();
    const badge = document.createElement("span");
    badge.setAttribute("data-testid", "uno-badge");
    refs.badgeRefs.current.bob = badge;
    renderHook(() => useTableAnimations(refs));

    // Act
    act(() => useGameStore.getState().applyUnoSaid({ user_id: 2, user: "bob", message: "ok" }));

    // Assert
    expect(tableAnim.popUnoBadge).toHaveBeenCalledWith(badge);
  });

  it("sacude al desafiado en uno-challenged", () => {
    // Arrange
    const refs = buildRefs();
    const bobSeat = seat("bob");
    refs.seatRefs.current.bob = bobSeat;
    useGameStore.getState().setUsernameById({ 1: "alice", 2: "bob" });
    renderHook(() => useTableAnimations(refs));

    // Act
    act(() => useGameStore.getState().applyUnoChallenged({
      user_id: 1,
      user: "alice",
      message: "Challenge successful",
      challenged: 2,
      penalty_cards: 2,
      current_player: "bob",
      direction: 1,
      deck_remaining: 36,
      cards: 7,
    }));

    // Assert
    expect(tableAnim.shakeSeat).toHaveBeenCalledWith(bobSeat);
  });

  it("lanza confetti al terminar la partida", () => {
    // Arrange
    const refs = buildRefs();
    renderHook(() => useTableAnimations(refs));

    // Act
    act(() => useGameStore.getState().setStatus("finished"));

    // Assert
    expect(celebrateWin).toHaveBeenCalled();
  });
});
