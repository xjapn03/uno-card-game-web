import { Avatar } from "../ui/Avatar";

interface PlayerSeatProps {
  username: string;
  cardCount: number;
  unoCalled: boolean;
  isTurn: boolean;
  isMe?: boolean;
}

/**
 * Asiento de un jugador en la mesa: avatar, nombre, conteo de cartas y badge
 * UNO. El jugador en turno se resalta con un anillo. Nunca muestra cartas.
 */
export const PlayerSeat = ({ username, cardCount, unoCalled, isTurn, isMe }: PlayerSeatProps) => (
  <div
    data-testid={`seat-${username}`}
    className={`flex flex-col items-center gap-1 rounded-2xl px-3 py-2 ${
      isTurn ? "ring-2 ring-uno-yellow" : "ring-1 ring-slate-700"
    }`}
  >
    <Avatar name={username} size="md" />
    <span className="max-w-24 truncate text-xs font-semibold text-slate-200">
      {username}
      {isMe && <span className="text-slate-400"> (tu)</span>}
    </span>
    <div className="flex items-center gap-1.5">
      <span className="text-xs text-slate-400">{cardCount} cartas</span>
      {unoCalled && (
        <span
          data-testid="uno-badge"
          className="rounded-full bg-uno-yellow px-1.5 text-[10px] font-black text-slate-900"
        >
          UNO
        </span>
      )}
    </div>
  </div>
);
