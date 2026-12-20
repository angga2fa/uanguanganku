import { createContext, ReactNode, useCallback, useContext, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, RefreshCw, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastInput {
  id?: string;
  type: ToastType;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
}

interface ToastItem extends ToastInput {
  id: string;
}

interface ToastContextValue {
  showToast: (toast: ToastInput) => string;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (input: ToastInput): string => {
      const id = input.id || `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      const existingTimer = timersRef.current.get(id);
      if (existingTimer) {
        window.clearTimeout(existingTimer);
        timersRef.current.delete(id);
      }

      setToasts((prev) => {
        const filtered = prev.filter((item) => item.id !== id);
        return [...filtered.slice(-3), { ...input, id }];
      });

      const defaultDuration = input.type === 'error' ? 7500 : 3800;
      const duration = input.durationMs ?? defaultDuration;
      if (duration > 0) {
        const timerId = window.setTimeout(() => {
          timersRef.current.delete(id);
          setToasts((prev) => prev.filter((item) => item.id !== id));
        }, duration);
        timersRef.current.set(id, timerId);
      }

      return id;
    },
    []
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div
        className="fixed top-16 lg:top-20 right-3 sm:right-5 z-[80] flex flex-col gap-2.5 w-[calc(100%-1.5rem)] sm:w-96 pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((toast) => {
          const iconBg =
            toast.type === 'success'
              ? 'bg-[#34D399]'
              : toast.type === 'error'
              ? 'bg-[#FB7185]'
              : toast.type === 'warning'
              ? 'bg-[#FDE047]'
              : 'bg-[#38BDF8]';

          const icon =
            toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-black" />
            ) : toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-black" />
            ) : toast.type === 'warning' ? (
              <AlertTriangle className="w-4 h-4 text-black" />
            ) : (
              <Info className="w-4 h-4 text-black" />
            );

          return (
            <div
              key={toast.id}
              role="status"
              className="animate-reveal pointer-events-auto rounded-xl nb-card-sm bg-white text-black px-3.5 py-3 flex items-start gap-2.5"
            >
              <span className={`w-6 h-6 rounded-md border-2 border-black flex items-center justify-center shrink-0 ${iconBg}`}>
                {icon}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold leading-snug">{toast.title}</p>
                {toast.description && (
                  <p className="text-xs text-neutral-600 mt-0.5 leading-relaxed">
                    {toast.description}
                  </p>
                )}
                {toast.actionLabel && toast.onAction && (
                  <button
                    type="button"
                    onClick={() => {
                      toast.onAction?.();
                      dismissToast(toast.id);
                    }}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 hover:underline"
                  >
                    <RefreshCw className="w-3 h-3" />
                    {toast.actionLabel}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Tutup notifikasi"
                className="w-6 h-6 rounded-md border border-black/30 flex items-center justify-center text-black hover:bg-neutral-100 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
