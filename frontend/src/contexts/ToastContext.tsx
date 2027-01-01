import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

interface ToastItem {
  id: number;
  message: string;
  isError: boolean;
}

interface ToastContextValue {
  showToast: (message: string, isError?: boolean) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, isError = false) => {
    const text = String(message || '').trim();
    if (!text) return;
    setToasts((prev) => {
      if (prev.some((t) => t.message === text)) return prev;
      const id = Date.now() + Math.random();
      window.setTimeout(() => {
        setToasts((cur) => cur.filter((x) => x.id !== id));
      }, 3800);
      return [...prev.slice(-3), { id, message: text, isError }];
    });
  }, []);

  const dismiss = (id: number) => setToasts((cur) => cur.filter((x) => x.id !== id));

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        className="fixed top-20 right-4 z-[140] flex flex-col gap-2.5 max-w-[min(390px,calc(100vw-2rem))] pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.isError ? 'alert' : 'status'}
            className={`animate-toast pointer-events-auto flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold text-white border border-white/20 shadow-2xl ${
              t.isError
                ? 'bg-gradient-to-r from-red-600 to-rose-700'
                : 'bg-gradient-to-r from-emerald-600 to-teal-700'
            }`}
          >
            {t.isError ? (
              <AlertCircle className="w-5 h-5 shrink-0 text-white/95" />
            ) : (
              <CheckCircle2 className="w-5 h-5 shrink-0 text-white/95" />
            )}
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="opacity-75 hover:opacity-100 transition-opacity p-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
