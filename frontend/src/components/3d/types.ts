export type CameraPreset = 'full' | 'upper' | 'lower' | 'footwear';

export type MannequinBuild = 'male' | 'female' | 'neutral';

export type CharacterPose = 'neutral-fitting' | 'relaxed-casual';

export type HairStyle = 'cropped' | 'quiff' | 'flowing' | 'bun';

export type TextileType = 'cotton' | 'denim' | 'silk' | 'knit' | 'leather';

export interface SkinTonePreset {
  id: string;
  label: string;
  color: string;
  sheenColor: string;
  lipColor: string;
}

export const SKIN_TONES: SkinTonePreset[] = [
  {
    id: 'fair-ivory',
    label: 'Fair Ivory',
    color: '#efc6b0',
    sheenColor: '#f6a892',
    lipColor: '#c97b74',
  },
  {
    id: 'warm-wheatish',
    label: 'Warm Wheatish',
    color: '#d9a47f',
    sheenColor: '#e88b68',
    lipColor: '#b3665d',
  },
  {
    id: 'rich-caramel',
    label: 'Rich Caramel',
    color: '#b57b52',
    sheenColor: '#d07a52',
    lipColor: '#914d46',
  },
  {
    id: 'deep-espresso',
    label: 'Deep Espresso',
    color: '#734731',
    sheenColor: '#9b593c',
    lipColor: '#5c2f2c',
  },
];

export interface HairColorPreset {
  id: string;
  label: string;
  color: string;
}

export const HAIR_COLORS: HairColorPreset[] = [
  { id: 'espresso-black', label: 'Jet Black', color: '#1b1918' },
  { id: 'chestnut', label: 'Chestnut', color: '#4a2f21' },
  { id: 'auburn', label: 'Warm Auburn', color: '#703322' },
  { id: 'honey', label: 'Honey Blonde', color: '#b5894f' },
  { id: 'silver', label: 'Ash Silver', color: '#8d9096' },
];

export const HAIR_STYLES: Array<{ id: HairStyle; label: string }> = [
  { id: 'cropped', label: 'Short Crop' },
  { id: 'quiff', label: 'Swept Quiff' },
  { id: 'flowing', label: 'Flowing Waves' },
  { id: 'bun', label: 'Atelier Bun' },
];

export const CHARACTER_POSES: Array<{ id: CharacterPose; label: string }> = [
  { id: 'neutral-fitting', label: 'Neutral Fitting' },
  { id: 'relaxed-casual', label: 'Relaxed Stance' },
];

export const CAMERA_PRESETS: Record<
  CameraPreset,
  { label: string; position: [number, number, number]; target: [number, number, number] }
> = {
  full: {
    label: 'Full Body',
    position: [0.16, 1.15, 2.82],
    target: [0, 0.92, 0],
  },
  upper: {
    label: 'Upper Body & Face',
    position: [0.12, 1.44, 1.28],
    target: [0, 1.32, 0.02],
  },
  lower: {
    label: 'Lower Body',
    position: [0.22, 0.72, 1.68],
    target: [0, 0.6, 0],
  },
  footwear: {
    label: 'Footwear',
    position: [0.46, 0.27, 1.1],
    target: [0, 0.14, 0.04],
  },
};
