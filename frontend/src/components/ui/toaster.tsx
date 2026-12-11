'use client';

import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useEraFitStore } from '@/store/useEraFitStore';
import { cn } from '@/lib/utils';

export function Toaster() {
  const { toasts, dismissToast } = useEraFitStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'flex items-start gap-3 rounded-xl border bg-card p-3.5 shadow-lg',
            toast.variant === 'error' ? 'border-destructive/40 bg-red-50' : 'border-border'
          )}
        >
          {toast.variant === 'error' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          )}
          <div className="flex-1 text-sm">
            <p className="font-semibold text-foreground">{toast.title}</p>
            {toast.description && (
              <p className="mt-0.5 text-xs text-muted-foreground">{toast.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
