import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLeaveGame } from "../../hooks/useWaitingRoom";
import { notifyApiError } from "../../utils/api-error";
import { ConfirmDialog } from "../modals/ConfirmDialog";
import { Button } from "../ui/Button";

interface LeaveButtonProps {
  gameId: number | string;
}

/**
 * Abandona la partida (POST /leave) y vuelve al lobby.
 * H36: la confirmacion usa el ConfirmDialog propio (no window.confirm).
 */
export const LeaveButton = ({ gameId }: LeaveButtonProps) => {
  const navigate = useNavigate();
  const leave = useLeaveGame(gameId);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleConfirm = async () => {
    setConfirmOpen(false);
    try {
      await leave.mutateAsync();
      navigate("/");
    } catch (error) {
      notifyApiError(error);
    }
  };

  return (
    <>
      <Button
        variant="ghost"
        onClick={() => setConfirmOpen(true)}
        disabled={leave.isPending}
      >
        Abandonar partida
      </Button>
      {confirmOpen && (
        <ConfirmDialog
          title="Abandonar partida"
          message="¿Estás seguro de que quieres abandonar la partida?"
          confirmLabel="Sí, abandonar"
          onConfirm={handleConfirm}
          onCancel={() => setConfirmOpen(false)}
        />
      )}
    </>
  );
};
