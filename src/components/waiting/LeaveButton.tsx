import { useNavigate } from "react-router-dom";
import { useLeaveGame } from "../../hooks/useWaitingRoom";
import { notifyApiError } from "../../utils/api-error";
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
    } catch (error) {
      notifyApiError(error);
    }
  };

  return (
    <Button
      variant="ghost"
      onClick={() => {
        if (window.confirm("¿Estás seguro de que quieres abandonar la partida?")) {
          handleClick();
        }
      }}
      disabled={leave.isPending}
    >
      Abandonar partida
    </Button>
  );
};
