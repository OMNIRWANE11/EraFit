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
      'flex h-10 w-full rounded-md border border-white/[0.1] bg-[#18181E] px-3 py-2 text-sm text-[#F5F1E8] placeholder:text-[#9A958C]/75 focus-visible:border-[#D8B979]/55 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D8B979]/45 disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';
