import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-sm border px-2 py-0.5 text-[11px] font-medium tracking-wide transition-colors',
  {
    variants: {
      variant: {
        default: 'border-[#121212] bg-[#121212] text-[#F8F6F2]',
        secondary: 'border-[#E4DFD7] bg-[#F6F4EF] text-[#6B655E]',
        outline: 'border-[#E4DFD7] bg-[#FCFBF8] text-[#121212]',
        success: 'border-[#C8DDD1] bg-[#EEF5F0] text-[#265A3D]',
        warning: 'border-[#E8CFC4] bg-[#FAF1EC] text-[#9E492A]',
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
