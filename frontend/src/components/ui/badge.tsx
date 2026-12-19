import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-sm border px-2 py-0.5 text-[11px] font-medium tracking-wide transition-colors',
  {
    variants: {
      variant: {
        default: 'border-[#D8B979]/40 bg-[#D8B979] text-[#0A0A0C] font-semibold',
        secondary: 'border-white/[0.08] bg-[#18181E] text-[#9A958C]',
        outline: 'border-white/[0.12] bg-[#111115] text-[#F5F1E8]',
        success: 'border-emerald-400/25 bg-emerald-950/60 text-emerald-300',
        warning: 'border-[#D8B979]/30 bg-[#D8B979]/10 text-[#D8B979]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
