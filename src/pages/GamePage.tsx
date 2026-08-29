import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { History } from "lucide-react";
import { getPlayableCards } from "../game/card-play";
import { useGameSocket } from "../hooks/useGameSocket";
import { useHydrateGame } from "../hooks/useGameState";
import { useTableAnimations, animateMyPlay } from "../hooks/useTableAnimations";
import { useTapGuard } from "../hooks/useTapGuard";
import { useGameStore } from "../store/game.store";
import type { Card, CardColor } from "../types";
import { notifyApiError } from "../utils/api-error";
import { Spinner } from "../components/ui/Spinner";
import { Button } from "../components/ui/Button";
import { ErrorState } from "../components/ui/ErrorState";
import { PlayerHand } from "../components/cards/PlayerHand";
import { Deck } from "../components/cards/Deck";
import { DiscardPile } from "../components/cards/DiscardPile";
import { PlayerSeat } from "../components/table/PlayerSeat";
import { TurnIndicator } from "../components/table/TurnIndicator";
import { HistoryPanel } from "../components/table/HistoryPanel";
import { WildColorPicker } from "../components/modals/WildColorPicker";
import { GameOverModal } from "../components/modals/GameOverModal";
import { ConfirmDialog } from "../components/modals/ConfirmDialog";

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
  // H38: el error de /state se expone para no quedar en un Spinner infinito.
  const { stateError, retryState } = useHydrateGame(gameId);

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
  const turnHistory = useGameStore((state) => state.turnHistory);
  const setActiveColor = useGameStore((state) => state.setActiveColor);

  const [pendingWild, setPendingWild] = useState<Card | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [isUnoCalling, setIsUnoCalling] = useState(false);
  // H36: confirmacion de abandono con modal propio (no window.confirm).
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const actionGuard = useTapGuard();
  const drawGuard = useTapGuard();

  // Reset isUnoCalling if hand length changes or uno is confirmed
  useEffect(() => {
    setIsUnoCalling(false);
  }, [myHand.length, myUsername, players]);

  // Al cambiar la mano (jugada/robo confirmados) se limpia la seleccion.
  const myHandLength = useGameStore((state) => state.myHand.length);
  useEffect(() => {
    setSelectedIndex(null);
  }, [myHandLength]);

  if (stateError) {
    return (
      <ErrorState
        message="No se pudo cargar la partida. Revisa tu conexion."
        onRetry={retryState}
      />
    );
  }

  if (!status) {
    return <Spinner label="Preparando la mesa..." />;
  }

  const isMyTurn = myUsername !== null && currentPlayer === myUsername;
  const playableCards = getPlayableCards(myHand, topCard, activeColor);
  const canDraw = isMyTurn && playableCards.length === 0;
  const opponents = Object.keys(players).filter((name) => name !== myUsername);
  const userIdByUsername = Object.fromEntries(
    Object.entries(usernameById).map(([userId, user]) => [user, Number(userId)])
  );

  /** Emite la jugada con animacion optimista (y el color elegido en comodin).
   * H37: espera el ACK del servidor; si la jugada es rechazada o la red
   * falla, la carta sigue en la mano (el store no cambio) y se avisa.
   * `onReject` permite deshacer el optimismo local (p. ej. el color activo
   * elegido en un comodin) cuando el servidor NO confirma la jugada. */
  const playCard = async (
    card: Card,
    chosenColor?: CardColor,
    onReject?: () => void
  ) => {
    animateMyPlayToDiscard(card);
    try {
      await actions.playCard(card, chosenColor);
    } catch (error) {
      setSelectedIndex(null);
      onReject?.();
      notifyApiError(error);
    }
  };

  /**
   * Touch (PLAN-FRONTEND §9.2): primer toque selecciona la carta (la eleva);
   * segundo toque (o el boton Jugar) confirma la jugada.
   */
  const handleSelectCard = (card: Card, index: number) => {
    if (card.color === "wild") {
      setPendingWild(card);
      setSelectedIndex(null);
      return;
    }
    if (selectedIndex === index) {
      playCard(card);
      setSelectedIndex(null);
    } else {
      setSelectedIndex(index);
    }
  };

  const handlePlaySelected = () => {
    if (selectedIndex == null) return;
    const card = myHand[selectedIndex];
    if (card) playCard(card);
    setSelectedIndex(null);
  };

  const handleWildConfirm = (color: CardColor) => {
    // Optimismo LOCAL (halo + resaltado al instante): el store se entera del
    // color elegido ANTES del ACK. Si el servidor rechaza la jugada (o el ACK
    // expira), se RESTAURA el color anterior: si quedara el nuevo, el
    // resaltado mentiria (marcaria como jugables las cartas del color elegido
    // sobre un comodin que el servidor sigue validando con el color viejo) y
    // ademas bloquearia el robo (canDraw usa getPlayableCards).
    const previousColor = useGameStore.getState().activeColor;
    setActiveColor(color);
    if (pendingWild) playCard(pendingWild, color, () => setActiveColor(previousColor));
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
      <header className="flex flex-wrap items-center justify-between gap-2 px-safe pb-2 pt-3">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span
            aria-hidden="true"
            className={`size-2 rounded-full ${isConnected ? "bg-uno-green" : "bg-uno-yellow"}`}
          />
          {isConnected ? "Conectado" : "Reconectando..."}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setHistoryOpen((open) => !open)}
            aria-expanded={historyOpen}
            title="Historial"
            className="flex items-center justify-center rounded-full bg-slate-900 p-2 text-slate-300 ring-1 ring-slate-700 transition-colors hover:bg-slate-800"
          >
            <History className="size-4" aria-hidden="true" />
          </button>
          <TurnIndicator currentPlayer={currentPlayer} isMyTurn={isMyTurn} direction={direction} />
          <Button
            variant="ghost"
            onClick={() => setLeaveConfirmOpen(true)}
            className="text-uno-red hover:bg-uno-red/10"
          >
            Abandonar
          </Button>
        </div>
      </header>

      <section className="flex flex-wrap items-start justify-center gap-3 px-safe py-2">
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
                  onClick={() => actionGuard(() => actions.challengeUno(userIdByUsername[name]!))}
                  className="min-h-9 rounded-full bg-uno-red/20 px-3 py-1 text-xs font-semibold text-uno-red transition-colors hover:bg-uno-red/30"
                >
                  Desafiar
                </button>
              )}
          </div>
        ))}
      </section>

      <section className="flex flex-1 items-center justify-center gap-10 px-safe py-4">
        <div ref={deckRef}>
          <Deck
            count={deckRemaining}
            disabled={!canDraw}
            onDraw={() =>
              drawGuard(async () => {
                // H37: robo con ACK — si la red falla se avisa (el estado se
                // resincroniza con /state al reconectar).
                try {
                  await actions.drawCard();
                } catch (error) {
                  notifyApiError(error);
                }
              })
            }
          />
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
          <PlayerHand
            hand={myHand}
            topCard={topCard}
            activeColor={activeColor}
            isMyTurn={isMyTurn}
            selectedIndex={selectedIndex}
            onSelectCard={handleSelectCard}
          />
        </div>
      </section>

      {myHand.length === 1 && status === "active" && !players[myUsername!]?.unoCalled && (
        <Button
          variant="danger"
          disabled={isUnoCalling}
          onClick={() => {
            setIsUnoCalling(true);
            actions.sayUno();
          }}
          className="fixed bottom-40 left-1/2 z-30 -translate-x-1/2 animate-pulse text-lg shadow-lg shadow-slate-950/60 disabled:animate-none disabled:opacity-50"
        >
          UNO!
        </Button>
      )}

      {selectedIndex != null && (
        <Button
          onClick={handlePlaySelected}
          className="fixed bottom-24 right-4 z-30 shadow-lg shadow-slate-950/50"
        >
          Jugar
        </Button>
      )}

      {/* Historial button was moved to header */}

      {historyOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-slate-950/60 md:hidden"
            onClick={() => setHistoryOpen(false)}
            aria-hidden="true"
          />
          <aside
            data-testid="history-drawer"
            className="fixed inset-x-0 bottom-0 z-40 h-72 overflow-hidden rounded-t-2xl bg-slate-900 shadow-xl ring-1 ring-slate-700 md:inset-y-0 md:right-0 md:h-auto md:w-80 md:rounded-none"
          >
            <HistoryPanel
              entries={turnHistory}
              usernameById={usernameById}
              onClose={() => setHistoryOpen(false)}
            />
          </aside>
        </>
      )}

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
      {leaveConfirmOpen && (
        <ConfirmDialog
          title="Abandonar partida"
          message="¿Estás seguro de que quieres abandonar la partida?"
          confirmLabel="Sí, abandonar"
          onConfirm={async () => {
            setLeaveConfirmOpen(false);
            // H33: se espera el ACK del servidor antes de navegar.
            await actions.leave();
            navigate("/");
          }}
          onCancel={() => setLeaveConfirmOpen(false)}
        />
      )}
    </main>
  );
}
