import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { ClothingCategory, ClothingSize, OccasionTag } from '@/types/erafit';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCheckedTimestamp(iso?: string | null): string {
  if (!iso) return 'Recently verified';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Recently verified';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const CATEGORIES: ClothingCategory[] = [
  'Hat',
  'Top',
  'Outerwear',
  'Bottom',
  'Socks',
  'Shoes',
];

export const SIZES: ClothingSize[] = ['S', 'M', 'L', 'XL', 'XXL'];

export const OCCASIONS: Array<{
  tag: OccasionTag;
  subtitle: string;
  badge: string;
}> = [
  {
    tag: 'College',
    subtitle: 'Effortless everyday campus layers, cargos, tees & comfy sneakers',
    badge: 'Campus Ready',
  },
  {
    tag: 'Company Interview',
    subtitle: 'Sharp blazers, structured polos & crisp pleated trousers',
    badge: 'Career Polish',
  },
  {
    tag: 'Dinner Date',
    subtitle: 'Fluid satin shirts, flared silhouettes & moody evening tailoring',
    badge: 'Evening Glam',
  },
  {
    tag: 'Movies',
    subtitle: 'Laid-back 90s flannels, Y2K track layers & breathable denim',
    badge: 'Weekend Casual',
  },
  {
    tag: 'Family Function',
    subtitle: 'Elevated mandarin overshirts, jewel blouses & refined loafers',
    badge: 'Occasion Grace',
  },
  {
    tag: "Indian & Int'l Festivals",
    subtitle: 'Expressive statement looks for Diwali fests, concerts & cultural nights',
    badge: 'Festive Spirit',
  },
];
