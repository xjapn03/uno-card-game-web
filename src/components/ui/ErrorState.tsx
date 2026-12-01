import { AlertTriangle } from "lucide-react";
import { Button } from "./Button";

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

/**
 * Estado de error reutilizable (H21/H22/H38): en vez de un Spinner infinito o
 * un mensaje vacio enganoso, se muestra el fallo con un boton de reintento.
 * role="alert" para que los lectores de pantalla lo anuncien de inmediato.
 */
export const ErrorState = ({ message, onRetry }: ErrorStateProps) => (
  <div
    role="alert"
    className="flex min-h-24 flex-col items-center justify-center gap-3 rounded-2xl bg-slate-900 p-6 text-center ring-1 ring-slate-700"
  >
    <AlertTriangle className="size-6 text-uno-red" aria-hidden="true" />
    <p className="text-sm text-slate-300">{message}</p>
    {onRetry && (
      <Button variant="secondary" onClick={onRetry}>
        Reintentar
      </Button>
    )}
  </div>
);
