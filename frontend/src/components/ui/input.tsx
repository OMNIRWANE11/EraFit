import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type = 'text', ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      'flex h-10 w-full rounded-md border border-[#E4DFD7] bg-[#FFFFFF] px-3 py-2 text-sm text-[#121212] placeholder:text-[#6B655E]/70 focus-visible:border-[#121212] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#121212] disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';
