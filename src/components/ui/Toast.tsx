import React, { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { toastVariants } from '../motion';
import { Button } from './Button';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'info' | 'warning' | 'danger';
  title: string;
  description?: string;
}

interface ToastContextValue {
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastMessage[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `tw-toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setItems((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      dismiss(id);
    }, 4500);
  }, [dismiss]);

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div className="toast-viewport" role="region" aria-live="polite" aria-label="Notifications">
        <AnimatePresence initial={false}>
          {items.map((item) => (
            <AnimatedToastCard key={item.id} item={item} onDismiss={dismiss} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}

function AnimatedToastCard({
  item,
  onDismiss,
}: {
  item: ToastMessage;
  onDismiss: (id: string) => void;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      layout={!prefersReduced}
      variants={prefersReduced ? undefined : toastVariants}
      initial={prefersReduced ? undefined : 'initial'}
      animate={prefersReduced ? undefined : 'animate'}
      exit={prefersReduced ? undefined : 'exit'}
      className="tw-toast surface-raised"
      data-tone={item.tone}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-2)', minWidth: 0, flex: 1 }}>
        {item.tone === 'success' ? (
          <CheckCircle2 size={16} strokeWidth={1.5} aria-hidden="true" style={{ color: 'var(--status-success-text)', marginTop: 2 }} />
        ) : item.tone === 'danger' || item.tone === 'warning' ? (
          <TriangleAlert
            size={16}
            strokeWidth={1.5}
            aria-hidden="true"
            style={{ color: item.tone === 'danger' ? 'var(--status-danger-text)' : 'var(--status-warning-text)', marginTop: 2 }}
          />
        ) : (
          <Info size={16} strokeWidth={1.5} aria-hidden="true" style={{ color: 'var(--status-info-text)', marginTop: 2 }} />
        )}
        <div style={{ minWidth: 0 }}>
          <div className="type-callout" style={{ color: 'var(--text-primary)' }}>{item.title}</div>
          {item.description && <div className="type-footnote">{item.description}</div>}
        </div>
      </div>
      <Button
        iconOnly
        variant="tertiary"
        aria-label="Dismiss notification"
        tooltip="Dismiss"
        onClick={() => onDismiss(item.id)}
        style={{ height: 28, width: 28 }}
      >
        <X size={14} strokeWidth={1.5} aria-hidden="true" />
      </Button>
    </motion.div>
  );
}
