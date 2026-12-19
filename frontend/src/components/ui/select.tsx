'use client';

import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  className?: string;
  'aria-label'?: string;
}

export function Select({
  value,
  onValueChange,
  options,
  className,
  'aria-label': ariaLabel,
}: SelectProps) {
  return (
    <div className={cn('relative inline-flex w-full items-center', className)}>
      <select
        value={value}
        aria-label={ariaLabel}
        onChange={(e) => onValueChange(e.target.value)}
        className="h-9 w-full appearance-none rounded-md border border-[#E4DFD7] bg-[#FFFFFF] pl-3 pr-8 text-sm font-medium text-[#121212] focus-visible:border-[#121212] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#121212]"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-[#6B655E]" />
    </div>
  );
}
