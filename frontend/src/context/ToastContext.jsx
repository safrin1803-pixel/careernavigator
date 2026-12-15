import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    ({ title, message, type = 'info', duration = 4500 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, message, type }]);
      if (duration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
      return id;
    },
    [dismissToast]
  );

  const toast = {
    success: (message, title = 'Success') => addToast({ title, message, type: 'success' }),
    error: (message, title = 'Error') => addToast({ title, message, type: 'error' }),
    warning: (message, title = 'Notice') => addToast({ title, message, type: 'warning' }),
    info: (message, title = 'Info') => addToast({ title, message, type: 'info' }),
  };

  const icons = {
    success: <CheckCircle2 className="h-5 w-5 text-[#16A34A]" />,
    error: <XCircle className="h-5 w-5 text-[#DC2626]" />,
    warning: <AlertTriangle className="h-5 w-5 text-[#F59E0B]" />,
    info: <Info className="h-5 w-5 text-[#7027C8]" />,
  };

  const borders = {
    success: 'border-l-4 border-l-[#16A34A]',
    error: 'border-l-4 border-l-[#DC2626]',
    warning: 'border-l-4 border-l-[#F59E0B]',
    info: 'border-l-4 border-l-[#7027C8]',
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-start gap-3 rounded-xl border border-[#E6D6FF] bg-white p-3.5 shadow-lg ${borders[t.type]}`}
          >
            <div className="mt-0.5 shrink-0">{icons[t.type]}</div>
            <div className="min-w-0 flex-1">
              {t.title && <p className="text-sm font-semibold text-[#25213A]">{t.title}</p>}
              <p className="text-xs leading-relaxed text-[#77738A]">{t.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="rounded-lg p-1 text-[#77738A] hover:bg-[#F8F7FC] hover:text-[#25213A]"
              aria-label="Close notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
