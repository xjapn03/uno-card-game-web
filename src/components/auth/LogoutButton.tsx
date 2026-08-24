import { useNavigate } from "react-router-dom";
import { useLogout } from "../../hooks/useAuth";
import { notifyApiError } from "../../utils/api-error";
import { Button } from "../ui/Button";

/**
 * Cierra la sesion SOLO tras confirmacion 200 del backend (blacklist del jti
 * en el servidor). Si la llamada falla, la sesion local no se toca y se
 * muestra un toast.
 */
export const LogoutButton = () => {
  const navigate = useNavigate();
  const logout = useLogout();

  const handleClick = async () => {
    try {
      await logout.mutateAsync();
      navigate("/login", { replace: true });
    } catch (error) {
      notifyApiError(error);
    }
  };

  return (
    <Button variant="ghost" onClick={handleClick} disabled={logout.isPending}>
      Cerrar sesion
    </Button>
  );
};
