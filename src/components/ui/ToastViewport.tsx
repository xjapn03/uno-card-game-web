import { useEffect } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useToastStore, type Toast } from "../../store/toast.store";

const DURATION_BY_TYPE: Record<Toast["type"], number> = {
  error: 5000,
  success: 3000,
  info: 3000,
};

const styleByType: Record<Toast["type"], { classes: string; Icon: typeof Info }> = {
  error: { classes: "bg-uno-red text-white", Icon: AlertCircle },
  success: { classes: "bg-uno-green text-white", Icon: CheckCircle2 },
  info: { classes: "bg-slate-800 text-slate-100 ring-1 ring-slate-600", Icon: Info },
};

// H39: los errores se anuncian como "alert" (assertivo, los lectores de
// pantalla lo leen de inmediato); el resto como "status" (polite).
const roleByType: Record<Toast["type"], "alert" | "status"> = {
  error: "alert",
  success: "status",
  info: "status",
};

const ToastItem = ({ toast, onClose }: { toast: Toast; onClose: () => void }) => {
  const { classes, Icon } = styleByType[toast.type];

  useEffect(() => {
    const timer = setTimeout(onClose, DURATION_BY_TYPE[toast.type]);
    return () => clearTimeout(timer);
  }, [toast.id, toast.type, onClose]);

  return (
    <div
      role={roleByType[toast.type]}
      className={`flex w-full max-w-sm items-start gap-2 rounded-xl px-4 py-3 shadow-lg ${classes}`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p className="flex-1 text-sm">{toast.message}</p>
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar notificacion"
        className="rounded p-0.5 transition-opacity hover:opacity-70"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
};

/**
 * Viewport global de toasts (fijo arriba, apilado). Se monta en App.tsx.
 */
export const ToastViewport = () => {
  const toasts = useToastStore((state) => state.toasts);
  const removeToast = useToastStore((state) => state.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex flex-col items-center gap-2 px-4">
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto w-full max-w-sm">
          <ToastItem toast={toast} onClose={() => removeToast(toast.id)} />
        </div>
      ))}
    </div>
  );
};
