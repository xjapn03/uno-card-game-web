import { Loader2 } from "lucide-react";

interface SpinnerProps {
  label?: string;
}

export const Spinner = ({ label }: SpinnerProps) => (
  <div
    role="status"
    aria-live="polite"
    className="flex min-h-24 items-center justify-center gap-2 text-slate-400"
  >
    <Loader2 className="size-6 animate-spin" aria-hidden="true" />
    {label && <span className="text-sm">{label}</span>}
    <span className="sr-only">Cargando</span>
  </div>
);
