import { useId } from "react";
import { Button } from "../ui/Button";
import { Modal } from "./Modal";

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Dialogo de confirmacion propio (H36): reemplaza window.confirm, que es
 * bloqueante, inconsistente con el design system y rompe la automatizacion
 * E2E. Usa el Modal base (Escape / click en el fondo cancelan).
 * H40: el titulo queda enlazado al dialogo via aria-labelledby.
 */
export const ConfirmDialog = ({
  title,
  message,
  confirmLabel,
  cancelLabel = "Volver",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) => {
  const titleId = useId();

  return (
    <Modal onClose={onCancel} labelledBy={titleId}>
      <div className="flex flex-col gap-4">
        <h2 id={titleId} className="text-lg font-bold text-white">
          {title}
        </h2>
        <p className="text-sm text-slate-300">{message}</p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
