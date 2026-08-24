import { useNavigate } from "react-router-dom";
import { useLeaveGame } from "../../hooks/useWaitingRoom";
import { Button } from "../ui/Button";

interface LeaveButtonProps {
  gameId: number | string;
}

/**
 * Abandona la partida (POST /leave) y vuelve al lobby.
 */
export const LeaveButton = ({ gameId }: LeaveButtonProps) => {
  const navigate = useNavigate();
  const leave = useLeaveGame(gameId);

  const handleClick = async () => {
    try {
      await leave.mutateAsync();
      navigate("/");
    } catch {
      // Toast centralizado en feature/fe-error-handling-and-toasts.
    }
  };

  return (
    <Button variant="ghost" onClick={handleClick} disabled={leave.isPending}>
      Abandonar partida
    </Button>
  );
};
