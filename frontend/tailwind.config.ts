import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
      },
      colors: {
        obsidian: '#09090B',
        rail: '#111115',
        surface: '#18181E',
        ivory: '#F5F1E8',
        stone: '#9A958C',
        champagne: {
          DEFAULT: '#D8B979',
          hover: '#E8CFA0',
          ink: '#0A0A0C',
        },
        border: 'rgba(255, 255, 255, 0.08)',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: '#09090B',
        foreground: '#F5F1E8',
        primary: {
          DEFAULT: '#D8B979',
          foreground: '#0A0A0C',
        },
        secondary: {
          DEFAULT: '#18181E',
          foreground: '#F5F1E8',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: '#F5F1E8',
        },
        muted: {
          DEFAULT: '#18181E',
          foreground: '#9A958C',
        },
        accent: {
          DEFAULT: '#18181E',
          foreground: '#D8B979',
        },
        popover: {
          DEFAULT: '#111115',
          foreground: '#F5F1E8',
        },
        card: {
          DEFAULT: '#111115',
          foreground: '#F5F1E8',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 1px)',
        sm: 'calc(var(--radius) - 2px)',
      },
    },
  },
  plugins: [],
};

export default config;
