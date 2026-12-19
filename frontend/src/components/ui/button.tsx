import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-semibold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D8B979] disabled:pointer-events-none disabled:opacity-45',
  {
    variants: {
      variant: {
        default: 'bg-[#D8B979] text-[#0A0A0C] hover:bg-[#E8CFA0]',
        secondary:
          'border border-white/[0.08] bg-[#18181E] text-[#F5F1E8] hover:border-[#D8B979]/35 hover:bg-[#1F1F27]',
        outline:
          'border border-white/[0.12] bg-[#111115] text-[#F5F1E8] hover:border-[#D8B979]/45 hover:bg-[#18181E]',
        ghost: 'text-[#9A958C] hover:bg-white/[0.06] hover:text-[#F5F1E8]',
        destructive: 'bg-[#7F2929] text-[#F5F1E8] hover:bg-[#963333]',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 px-3 text-xs',
        lg: 'h-11 px-6 text-sm',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
