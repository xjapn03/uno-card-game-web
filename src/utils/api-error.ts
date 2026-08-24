import { toApiError } from "../api/http";
import { useToastStore } from "../store/toast.store";

/**
 * Muestra un toast de error normalizando cualquier error de Axios al
 * contrato del backend ({ errors: string[] }). Usado en catch de mutaciones.
 */
export const notifyApiError = (error: unknown) => {
  const { errors } = toApiError(error);
  useToastStore.getState().addError(errors[0] ?? "Error inesperado.");
};
