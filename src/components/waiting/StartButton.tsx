import { usePlayers, useStartGame } from "../../hooks/useWaitingRoom";
import { Button } from "../ui/Button";

interface StartButtonProps {
  gameId: number | string;
}

/**
 * Boton de inicio (solo creador). Habilitado cuando hay >= 2 jugadores y
 * todos listos (el backend valida lo mismo; aqui solo es feedback visual).
 */
export const StartButton = ({ gameId }: StartButtonProps) => {
  const startGame = useStartGame(gameId);
  const { data } = usePlayers(gameId);

  const players = data?.players ?? [];
  const canStart = players.length >= 2 && players.every((player) => player.is_ready);

  const handleClick = async () => {
    try {
      await startGame.mutateAsync();
    } catch {
      // Toast centralizado en feature/fe-error-handling-and-toasts.
    }
  };

  return (
    <Button onClick={handleClick} disabled={!canStart || startGame.isPending}>
      Iniciar partida
    </Button>
  );
};
