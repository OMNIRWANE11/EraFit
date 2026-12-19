'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

interface SliderProps {
  value: number[];
  min: number;
  max: number;
  step?: number;
  onValueChange: (val: number[]) => void;
  className?: string;
  id?: string;
  'aria-label'?: string;
}

export function Slider({
  value,
  min,
  max,
  step = 1,
  onValueChange,
  className,
  id,
  'aria-label': ariaLabel,
}: SliderProps) {
  const current = value[0] ?? min;
  const pct = Math.min(100, Math.max(0, ((current - min) / (max - min || 1)) * 100));

  return (
    <div className={cn('relative flex w-full items-center py-2', className)}>
      <div className="relative h-[3px] w-full overflow-hidden rounded-full bg-white/[0.1]">
        <div
          className="h-full bg-[#D8B979] transition-[width] duration-75"
          style={{ width: `${pct}%` }}
        />
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={current}
        aria-label={ariaLabel}
        onChange={(e) => onValueChange([Number(e.target.value)])}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
      <div
        className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 rounded-full border-2 border-[#D8B979] bg-[#0A0A0C] shadow-sm transition-[left] duration-75"
        style={{ left: `${pct}%` }}
      />
    </div>
  );
}
