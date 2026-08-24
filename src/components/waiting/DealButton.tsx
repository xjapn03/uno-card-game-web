import { useNavigate } from "react-router-dom";
import { useDealCards } from "../../hooks/useWaitingRoom";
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
    } catch {
      // Toast centralizado en feature/fe-error-handling-and-toasts.
    }
  };

  return (
    <Button onClick={handleClick} disabled={deal.isPending}>
      Repartir cartas
    </Button>
  );
};
