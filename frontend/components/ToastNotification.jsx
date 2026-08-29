'use client';
import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { AlertTriangle, CheckCircle, Info, X, Bell, Zap } from 'lucide-react';

const ToastContext = createContext(null);

const TOAST_ICONS = {
  critical: AlertTriangle,
  warning: AlertTriangle,
  success: CheckCircle,
  info: Info,
  alert: Bell,
  incident: Zap,
};

const TOAST_STYLES = {
  critical: 'border-red-500/40 bg-red-500/10 text-red-400',
  warning: 'border-orange-500/40 bg-orange-500/10 text-orange-400',
  success: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400',
  info: 'border-blue-500/40 bg-blue-500/10 text-blue-400',
  alert: 'border-amber-500/40 bg-amber-500/10 text-amber-400',
  incident: 'border-red-500/40 bg-red-500/10 text-red-400',
};

const TOAST_AUTO_DISMISS_MS = {
  critical: 8000,
  warning: 6000,
  success: 4000,
  info: 5000,
  alert: 6000,
  incident: 7000,
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const toastIdRef = useRef(0);

  const addToast = useCallback((message, type = 'info', options = {}) => {
    const id = ++toastIdRef.current;
    const toast = {
      id,
      message,
      type,
      title: options.title || null,
      timestamp: new Date().toISOString(),
    };

    setToasts(prev => {
      const next = [toast, ...prev];
      // Max 5 toasts visible at once
      return next.slice(0, 5);
    });

    // Auto-dismiss
    const dismissMs = options.duration || TOAST_AUTO_DISMISS_MS[type] || 5000;
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, dismissMs);

    return id;
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

function ToastContainer({ toasts, onDismiss }) {
  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((toast, index) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} index={index} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onDismiss, index }) {
  const [visible, setVisible] = useState(false);
  const Icon = TOAST_ICONS[toast.type] || Info;
  const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;

  useEffect(() => {
    // Trigger entrance animation
    const timer = setTimeout(() => setVisible(true), 10);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 backdrop-blur-xl shadow-2xl shadow-black/40 transition-all duration-300 ${style} ${
        visible ? 'translate-x-0 opacity-100' : 'translate-x-8 opacity-0'
      }`}
      role="alert"
      style={{ transitionDelay: `${index * 50}ms` }}
    >
      <Icon size={18} className="flex-shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        {toast.title && (
          <p className="text-sm font-medium text-white mb-0.5">{toast.title}</p>
        )}
        <p className="text-xs leading-relaxed opacity-90">{toast.message}</p>
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        className="flex-shrink-0 p-0.5 rounded hover:bg-white/10 transition-colors opacity-60 hover:opacity-100"
        aria-label="Dismiss"
      >
        <X size={14} />
      </button>
    </div>
  );
}
