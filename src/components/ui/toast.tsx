"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

const ToastContext = createContext<(message: string) => void>(() => {});

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string }>();
  const show = useCallback(
    (message: string) =>
      setToast((current) => ({ id: (current?.id ?? 0) + 1, message })),
    [],
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(undefined), 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={show}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--nav-height)+env(safe-area-inset-bottom)+1rem)] z-50 flex justify-center px-4 md:bottom-8"
      >
        {toast && (
          <p
            key={toast.id}
            className="bg-ink rounded-full px-5 py-3 text-sm font-bold text-white shadow-lg"
          >
            {toast.message}
          </p>
        )}
      </div>
    </ToastContext>
  );
}
