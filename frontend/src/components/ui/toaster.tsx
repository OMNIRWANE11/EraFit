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
            'flex items-start gap-3 rounded-md border bg-[#FCFBF8] p-4',
            toast.variant === 'error'
              ? 'border-[#C98585] bg-[#FDF5F5]'
              : 'border-[#E4DFD7]'
          )}
        >
          {toast.variant === 'error' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#8F2D2D]" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#265A3D]" />
          )}
          <div className="flex-1 text-sm">
            <p className="font-medium text-[#121212]">{toast.title}</p>
            {toast.description && (
              <p className="mt-0.5 text-xs leading-relaxed text-[#6B655E]">
                {toast.description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 text-[#6B655E] transition-colors hover:text-[#121212]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
