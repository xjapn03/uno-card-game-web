import { create } from "zustand";

export type ToastType = "error" | "success" | "info";

export interface Toast {
  id: number;
  type: ToastType;
  message: string;
}

interface ToastState {
  toasts: Toast[];
  addToast: (type: ToastType, message: string) => void;
  addError: (message: string) => void;
  addSuccess: (message: string) => void;
  addInfo: (message: string) => void;
  removeToast: (id: number) => void;
  clearToasts: () => void;
}

let nextId = 1;

/**
 * Toasts globales (errores REST y de socket, avisos de exito). El
 * ToastViewport los renderiza y auto-descarta con timeout.
 */
export const useToastStore = create<ToastState>()((set) => ({
  toasts: [],
  addToast: (type, message) =>
    set((state) => ({ toasts: [...state.toasts, { id: nextId++, type, message }] })),
  addError: (message) =>
    set((state) => ({ toasts: [...state.toasts, { id: nextId++, type: "error", message }] })),
  addSuccess: (message) =>
    set((state) => ({ toasts: [...state.toasts, { id: nextId++, type: "success", message }] })),
  addInfo: (message) =>
    set((state) => ({ toasts: [...state.toasts, { id: nextId++, type: "info", message }] })),
  removeToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
  clearToasts: () => set({ toasts: [] }),
}));
