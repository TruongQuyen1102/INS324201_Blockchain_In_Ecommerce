import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { MaterialIcon } from './Icon';

export type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TOAST_STYLES: Record<ToastVariant, { box: string; icon: string }> = {
  success: {
    box: 'bg-success-surface border-success text-on-success-surface',
    icon: 'check_circle',
  },
  error: {
    box: 'bg-error-surface border-error text-on-error-surface',
    icon: 'error',
  },
  info: {
    box: 'bg-info-surface border-info text-on-info-surface',
    icon: 'info',
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, variant: ToastVariant = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, variant }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4000);
  }, []);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-lg right-lg z-50 flex flex-col gap-sm max-w-sm w-full pointer-events-none px-md sm:px-0"
      >
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.variant];
          return (
            <div
              key={toast.id}
              role={toast.variant === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto flex items-center justify-between gap-sm px-md py-sm rounded-md border shadow-md ${style.box}`}
            >
              <div className="flex items-center gap-sm">
                <MaterialIcon name={style.icon} size={18} />
                <span className="font-label text-label-lg">{toast.message}</span>
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="p-xs rounded hover:bg-black/5"
              >
                <MaterialIcon name="close" size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
