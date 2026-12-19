import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { useUiStore } from '@/stores/ui-store';
import { cn } from '@/lib/cn';

export function Toaster() {
  const toasts = useUiStore((s) => s.toasts);
  const dismiss = useUiStore((s) => s.dismissToast);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4 sm:right-4 sm:left-auto sm:items-end"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className="animate-slide-up pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl bg-zinc-900 py-2.5 pr-2 pl-4 text-sm text-white shadow-lg ring-1 ring-white/10 dark:bg-zinc-800"
        >
          {t.tone === 'success' && (
            <CheckCircle2 className="size-4 shrink-0 text-emerald-400" aria-hidden />
          )}
          {t.tone === 'error' && (
            <AlertCircle className="size-4 shrink-0 text-red-400" aria-hidden />
          )}
          <span className="min-w-0 flex-1">{t.message}</span>
          {t.action && (
            <button
              type="button"
              className={cn('text-accent-300 rounded-md px-2 py-1 font-semibold hover:bg-white/10')}
              onClick={() => {
                t.action!.onClick();
                dismiss(t.id);
              }}
            >
              {t.action.label}
            </button>
          )}
          <button
            type="button"
            aria-label="Dismiss"
            className="rounded-md p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
            onClick={() => dismiss(t.id)}
          >
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
