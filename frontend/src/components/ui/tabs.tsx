'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

interface TabItem {
  value: string;
  label: string;
  badge?: string;
}

interface TabsProps {
  items: TabItem[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
}

export function Tabs({ items, value, onValueChange, className }: TabsProps) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-[#E4DFD7]',
        className
      )}
      role="tablist"
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onValueChange(item.value)}
            className={cn(
              '-mb-px inline-flex items-center gap-1.5 border-b-2 pb-2.5 pt-1 text-sm font-medium tracking-wide transition-colors',
              active
                ? 'border-[#121212] text-[#121212]'
                : 'border-transparent text-[#6B655E] hover:border-[#D5CFC6] hover:text-[#121212]'
            )}
          >
            <span>{item.label}</span>
            {item.badge && (
              <span
                className={cn(
                  'text-[11px] font-medium tabular-nums',
                  active ? 'text-[#B85D3B]' : 'text-[#6B655E]/75'
                )}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
