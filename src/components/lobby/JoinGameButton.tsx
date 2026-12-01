import { useNavigate } from "react-router-dom";
import { toApiError } from "../../api/http";
import { useJoinGame } from "../../hooks/useGames";
import { notifyApiError } from "../../utils/api-error";
import { Button } from "../ui/Button";

interface JoinGameButtonProps {
  gameId: number;
}

/**
 * Boton para unirse a una partida waiting. Si el backend responde 409
 * "ya esta en el juego", igual navega a la sala (el usuario ya era parte).
 * Otros errores se muestran como toast.
 */
export const JoinGameButton = ({ gameId }: JoinGameButtonProps) => {
  const navigate = useNavigate();
  const join = useJoinGame(gameId);

  const handleClick = async () => {
    try {
      await join.mutateAsync();
      navigate(`/games/${gameId}`);
    } catch (error) {
      const apiError = toApiError(error);
      const alreadyJoined = apiError.errors.some((message) =>
        message.includes("ya esta en el juego")
      );
      if (alreadyJoined) {
        navigate(`/games/${gameId}`);
        return;
      }
      notifyApiError(error);
    }
  };

  return (
    <Button variant="secondary" onClick={handleClick} disabled={join.isPending}>
      Unirse
    </Button>
  );
};
