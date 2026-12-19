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
        'flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-white/[0.08]',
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
              '-mb-px inline-flex items-center gap-1.5 border-b pb-2.5 pt-1 text-sm font-medium tracking-wide transition-colors',
              active
                ? 'border-[#D8B979] text-[#F5F1E8]'
                : 'border-transparent text-[#9A958C] hover:border-white/25 hover:text-[#F5F1E8]'
            )}
          >
            <span>{item.label}</span>
            {item.badge && (
              <span
                className={cn(
                  'text-[11px] font-medium tabular-nums',
                  active ? 'text-[#D8B979]' : 'text-[#9A958C]'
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
