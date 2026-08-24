import type { ReactNode } from "react";
import { useEffect } from "react";

interface ModalProps {
  children: ReactNode;
  onClose?: () => void;
}

/**
 * Modal base accesible: overlay + dialogo, cierra con Escape o al tocar el
 * fondo. El contenido no propaga el click.
 */
export const Modal = ({ children, onClose }: ModalProps) => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-2xl bg-slate-900 p-6 ring-1 ring-slate-700"
      >
        {children}
      </div>
    </div>
  );
};
