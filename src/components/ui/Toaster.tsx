import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useToastStore } from '@/stores/toastStore';

export function Toaster() {
  const { toasts, dismiss } = useToastStore();

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed left-1/2 top-20 z-[60] flex w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2.5"
    >
      <AnimatePresence>
        {toasts.map((t) => {
          const icon =
            t.variant === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
            ) : t.variant === 'error' ? (
              <AlertCircle className="h-4 w-4 text-red-700 shrink-0" />
            ) : t.variant === 'warning' ? (
              <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
            ) : (
              <Info className="h-4 w-4 text-gold-600 shrink-0" />
            );

          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-ivory-300 bg-white/95 p-3.5 shadow-stationery backdrop-blur"
            >
              <div className="mt-0.5">{icon}</div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-forest">{t.title}</p>
                {t.description && (
                  <p className="mt-0.5 text-xs text-charcoal-muted leading-relaxed">{t.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="text-charcoal-subtle hover:text-forest"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
