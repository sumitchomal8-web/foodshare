import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: {
    border: 'border-forest/25 bg-surface',
    icon: <CheckCircle2 className="w-5 h-5 text-forest flex-shrink-0" aria-hidden="true" />,
  },
  error: {
    border: 'border-danger/30 bg-surface',
    icon: <AlertCircle className="w-5 h-5 text-danger flex-shrink-0" aria-hidden="true" />,
  },
  warning: {
    border: 'border-warn-text/30 bg-warn',
    icon: <AlertTriangle className="w-5 h-5 text-warn-text flex-shrink-0" aria-hidden="true" />,
  },
  info: {
    border: 'border-line bg-surface',
    icon: <Info className="w-5 h-5 text-forest flex-shrink-0" aria-hidden="true" />,
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info', duration = 3500) => {
      const id = Date.now() + Math.random().toString(36).substring(2, 7);
      const safeMessage =
        typeof message === 'string' ? message : 'Action completed.';
      setToasts((prev) => [...prev, { id, message: safeMessage, type }]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((t) => {
          const style = TOAST_STYLES[t.type] || TOAST_STYLES.info;
          return (
            <div
              key={t.id}
              role="status"
              className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border shadow-lg animate-fade-up ${style.border}`}
            >
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5">{style.icon}</div>
                <p className="text-xs font-semibold text-ink leading-snug">{t.message}</p>
              </div>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                aria-label="Dismiss notification"
                className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-full text-ink-soft hover:text-ink hover:bg-paper transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
