import type { ReactNode } from "react";
import { useEffect, useRef } from "react";

interface ModalProps {
  children: ReactNode;
  onClose?: () => void;
  /** id del elemento que titula el dialogo (H40: aria-labelledby). */
  labelledBy?: string;
  /** id del elemento que describe el dialogo (H40: aria-describedby). */
  describedBy?: string;
}

// H40: elementos enfocables dentro del dialogo (el trap de Tab los cicla).
const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Modal base accesible (H40): overlay + dialogo, cierra con Escape o al tocar
 * el fondo. El contenido no propaga el click.
 *
 * Accesibilidad:
 *  - focus trap: Tab/Shift+Tab ciclan DENTRO del dialogo (no escapa al fondo).
 *  - foco entra al dialogo al abrir y se RESTAURA al elemento que lo abrio.
 *  - aria-labelledby/aria-describedby opcionales (los modales pasan el id de
 *    su titulo/descripcion).
 */
export const Modal = ({ children, onClose, labelledBy, describedBy }: ModalProps) => {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    // H40: al abrir, el foco entra al dialogo; al cerrar, vuelve al elemento
    // que lo abrio (el teclado y los lectores de pantalla no se pierden).
    const previousFocus = document.activeElement as HTMLElement | null;
    dialog.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose?.();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || active === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previousFocus?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-2xl bg-slate-900 p-6 ring-1 ring-slate-700 focus:outline-none"
      >
        {children}
      </div>
    </div>
  );
};
