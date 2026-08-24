import { usePlayers, useSetReady } from "../../hooks/useWaitingRoom";
import { useAuthStore } from "../../store/auth.store";
import { notifyApiError } from "../../utils/api-error";
import { Button } from "../ui/Button";

interface ReadyToggleProps {
  gameId: number | string;
}

/**
 * Boton "Marcarme listo" (POST /ready). El backend solo marca ready (no hay
 * unready), por eso una vez listo se muestra el estado, no otro boton.
 */
export const ReadyToggle = ({ gameId }: ReadyToggleProps) => {
  const setReady = useSetReady(gameId);
  const { data } = usePlayers(gameId);
  const myUsername = useAuthStore((state) => state.user?.username);

  const me = (data?.players ?? []).find((player) => player.user === myUsername);

  if (me?.is_ready) {
    return (
      <p className="text-center text-sm font-semibold text-uno-green">
        Ya estas listo. Esperando al resto...
      </p>
    );
  }

  const handleClick = async () => {
    try {
      await setReady.mutateAsync();
    } catch (error) {
      notifyApiError(error);
    }
  };

  return (
    <Button onClick={handleClick} disabled={setReady.isPending}>
      Marcarme listo
    </Button>
  );
};
