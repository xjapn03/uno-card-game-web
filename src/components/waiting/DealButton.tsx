import { useNavigate } from "react-router-dom";
import { useDealCards } from "../../hooks/useWaitingRoom";
import { notifyApiError } from "../../utils/api-error";
import { Button } from "../ui/Button";

interface DealButtonProps {
  gameId: number | string;
}

/**
 * Reparte las cartas (POST /deal) de una partida ya activa y navega a la
 * mesa. Cualquier jugador puede repartir (el backend solo exige estado
 * "active").
 */
export const DealButton = ({ gameId }: DealButtonProps) => {
  const navigate = useNavigate();
  const deal = useDealCards(gameId);

  const handleClick = async () => {
    try {
      await deal.mutateAsync();
      navigate(`/games/${gameId}/table`);
    } catch (error) {
      notifyApiError(error);
    }
  };

  return (
    <Button onClick={handleClick} disabled={deal.isPending}>
      Repartir cartas
    </Button>
  );
};
