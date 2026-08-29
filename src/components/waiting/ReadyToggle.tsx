import { usePlayers, useSetReady, useSetUnready } from "../../hooks/useWaitingRoom";
import { useAuthStore } from "../../store/auth.store";
import { notifyApiError } from "../../utils/api-error";
import { Button } from "../ui/Button";

interface ReadyToggleProps {
  gameId: number | string;
}

/**
 * Toggle de "listo" en la sala de espera: marcarse (POST /ready) y
 * desmarcarse (POST /unready, H35) — quien se marco por error ya no queda
 * atascado esperando a que el creador inicie.
 */
export const ReadyToggle = ({ gameId }: ReadyToggleProps) => {
  const setReady = useSetReady(gameId);
  const setUnready = useSetUnready(gameId);
  const { data } = usePlayers(gameId);
  const myUsername = useAuthStore((state) => state.user?.username);

  const me = (data?.players ?? []).find((player) => player.user === myUsername);

  const handleSetReady = async () => {
    try {
      await setReady.mutateAsync();
    } catch (error) {
      notifyApiError(error);
    }
  };

  const handleSetUnready = async () => {
    try {
      await setUnready.mutateAsync();
    } catch (error) {
      notifyApiError(error);
    }
  };

  if (me?.is_ready) {
    return (
      <Button
        variant="secondary"
        onClick={handleSetUnready}
        disabled={setUnready.isPending}
      >
        Cancelar listo
      </Button>
    );
  }

  return (
    <Button onClick={handleSetReady} disabled={setReady.isPending}>
      Marcarme listo
    </Button>
  );
};
