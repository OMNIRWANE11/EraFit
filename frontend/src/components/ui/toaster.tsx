'use client';

import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useEraFitStore } from '@/store/useEraFitStore';
import { cn } from '@/lib/utils';

export function Toaster() {
  const { toasts, dismissToast } = useEraFitStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex max-w-sm flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'flex items-start gap-3 rounded-md border bg-[#18181E] p-4 shadow-xl shadow-black/50',
            toast.variant === 'error'
              ? 'border-rose-500/35 bg-[#1F1215]'
              : 'border-[#D8B979]/25'
          )}
        >
          {toast.variant === 'error' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D8B979]" />
          )}
          <div className="flex-1 text-sm">
            <p className="font-medium text-[#F5F1E8]">{toast.title}</p>
            {toast.description && (
              <p className="mt-0.5 text-xs leading-relaxed text-[#9A958C]">
                {toast.description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 text-[#9A958C] transition-colors hover:text-[#F5F1E8]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
