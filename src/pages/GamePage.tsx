import { useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getPlayableCards } from "../game/card-play";
import { useGameSocket } from "../hooks/useGameSocket";
import { useHydrateGame } from "../hooks/useGameState";
import { useTableAnimations, animateMyPlay } from "../hooks/useTableAnimations";
import { useGameStore } from "../store/game.store";
import type { Card, CardColor } from "../types";
import { Spinner } from "../components/ui/Spinner";
import { Button } from "../components/ui/Button";
import { PlayerHand } from "../components/cards/PlayerHand";
import { Deck } from "../components/cards/Deck";
import { DiscardPile } from "../components/cards/DiscardPile";
import { PlayerSeat } from "../components/table/PlayerSeat";
import { TurnIndicator } from "../components/table/TurnIndicator";
import { WildColorPicker } from "../components/modals/WildColorPicker";
import { GameOverModal } from "../components/modals/GameOverModal";

/**
 * Mesa de juego completa (mobile-first, PLAN-FRONTEND §7.1):
 * oponentes arriba, mazo + descarte al centro, mi mano abajo (safe-area).
 * El boton "UNO!" aparece con 1 carta; el comodin abre el selector de color.
 * La autoridad de cada jugada es el backend (socket): aqui solo feedback.
 * Animaciones GSAP (feature/fe-gsap-animations) disparadas por eventos.
 */
export default function GamePage() {
  const { id } = useParams<{ id: string }>();
  const gameId = id!;
  const navigate = useNavigate();
  const { isConnected, actions } = useGameSocket(gameId);
  useHydrateGame(gameId);

  const handRef = useRef<HTMLDivElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  const discardRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const seatRefs = useRef<Record<string, HTMLElement | null>>({});
  const counterRefs = useRef<Record<string, HTMLElement | null>>({});
  const badgeRefs = useRef<Record<string, HTMLElement | null>>({});
  useTableAnimations({ handRef, deckRef, discardRef, overlayRef, seatRefs, counterRefs, badgeRefs });

  const status = useGameStore((state) => state.status);
  const currentPlayer = useGameStore((state) => state.currentPlayer);
  const direction = useGameStore((state) => state.direction);
  const topCard = useGameStore((state) => state.topCard);
  const deckRemaining = useGameStore((state) => state.deckRemaining);
  const players = useGameStore((state) => state.players);
  const myHand = useGameStore((state) => state.myHand);
  const myUsername = useGameStore((state) => state.myUsername);
  const usernameById = useGameStore((state) => state.usernameById);
  const activeColor = useGameStore((state) => state.activeColor);
  const winner = useGameStore((state) => state.winner);
  const scores = useGameStore((state) => state.scores);
  const setActiveColor = useGameStore((state) => state.setActiveColor);

  const [pendingWild, setPendingWild] = useState<Card | null>(null);

  if (!status) {
    return <Spinner label="Preparando la mesa..." />;
  }

  const isMyTurn = myUsername !== null && currentPlayer === myUsername;
  const playableCards = getPlayableCards(myHand, topCard);
  const canDraw = isMyTurn && playableCards.length === 0;
  const opponents = Object.keys(players).filter((name) => name !== myUsername);
  const userIdByUsername = Object.fromEntries(
    Object.entries(usernameById).map(([userId, user]) => [user, Number(userId)])
  );

  const handlePlay = (card: Card) => {
    if (card.color === "wild") {
      setPendingWild(card);
      return;
    }
    animateMyPlayToDiscard(card);
    actions.playCard(card);
  };

  const handleWildConfirm = (color: CardColor) => {
    setActiveColor(color);
    if (pendingWild) {
      animateMyPlayToDiscard(pendingWild);
      actions.playCard(pendingWild);
    }
    setPendingWild(null);
  };

  /** Feedback optimista: clona la carta tocada y la vuela hacia el descarte. */
  const animateMyPlayToDiscard = (card: Card) => {
    const cardEl = handRef.current?.querySelector(
      `[data-testid="card-${card.color}-${card.value}"]`
    );
    if (cardEl instanceof HTMLElement && discardRef.current && overlayRef.current) {
      animateMyPlay(overlayRef.current, cardEl, discardRef.current);
    }
  };

  return (
    <main className="flex min-h-dvh flex-col bg-slate-950">
      <header className="flex flex-wrap items-center justify-between gap-2 px-4 pb-2 pt-3">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span
            aria-hidden="true"
            className={`size-2 rounded-full ${isConnected ? "bg-uno-green" : "bg-uno-yellow"}`}
          />
          {isConnected ? "Conectado" : "Reconectando..."}
        </div>
        <TurnIndicator currentPlayer={currentPlayer} isMyTurn={isMyTurn} direction={direction} />
        {myHand.length === 1 && status === "active" && (
          <Button variant="danger" onClick={() => actions.sayUno()} className="animate-pulse">
            UNO!
          </Button>
        )}
      </header>

      <section className="flex flex-wrap items-start justify-center gap-3 px-4 py-2">
        {opponents.length === 0 && (
          <p className="text-sm text-slate-500">Esperando jugadores...</p>
        )}
        {opponents.map((name) => (
          <div
            key={name}
            ref={(el) => {
              seatRefs.current[name] = el;
            }}
            className="flex flex-col items-center gap-1"
          >
            <PlayerSeat
              username={name}
              cardCount={players[name].cardCount}
              unoCalled={players[name].unoCalled}
              isTurn={currentPlayer === name}
              counterRef={(el) => {
                counterRefs.current[name] = el;
              }}
              badgeRef={(el) => {
                badgeRefs.current[name] = el;
              }}
            />
            {players[name].cardCount === 1 &&
              !players[name].unoCalled &&
              userIdByUsername[name] !== undefined && (
                <button
                  type="button"
                  onClick={() => actions.challengeUno(userIdByUsername[name]!)}
                  className="rounded-full bg-uno-red/20 px-2 py-0.5 text-xs font-semibold text-uno-red transition-colors hover:bg-uno-red/30"
                >
                  Desafiar
                </button>
              )}
          </div>
        ))}
      </section>

      <section className="flex flex-1 items-center justify-center gap-10 py-4">
        <div ref={deckRef}>
          <Deck count={deckRemaining} disabled={!canDraw} onDraw={() => actions.drawCard()} />
        </div>
        <div ref={discardRef}>
          <DiscardPile topCard={topCard} activeColor={activeColor} />
        </div>
      </section>

      <section className="flex flex-col gap-1 border-t border-slate-800 bg-slate-900/80 pb-safe pt-2">
        <div className="flex items-center justify-between px-3 text-xs text-slate-400">
          <span>{myUsername ?? "..."}</span>
          {canDraw && <span className="text-uno-yellow">Roba del mazo</span>}
        </div>
        <div ref={handRef}>
          <PlayerHand hand={myHand} topCard={topCard} isMyTurn={isMyTurn} onPlayCard={handlePlay} />
        </div>
      </section>

      {/* Overlay fijo para las cartas voladoras (clonadas), sin capturar eventos. */}
      <div ref={overlayRef} className="pointer-events-none fixed inset-0 z-40" aria-hidden="true" />

      {pendingWild && (
        <WildColorPicker
          onConfirm={handleWildConfirm}
          onCancel={() => setPendingWild(null)}
        />
      )}
      {status === "finished" && winner && (
        <GameOverModal
          winner={winner}
          scores={scores}
          onBackToLobby={() => navigate("/")}
        />
      )}
    </main>
  );
}
