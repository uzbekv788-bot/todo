import type { Config } from 'tailwindcss';

export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#1C1B19', 2: '#2B2926', 3: '#3A3733' },
        paper: { DEFAULT: '#F4F1EA', 2: '#FBFAF6', 3: '#EAE6DC' },
        line: { DEFAULT: '#DDD8CC', 2: '#C9C3B4' },
        muted: { DEFAULT: '#6F6A60', 2: '#948E82' },
        accent: { DEFAULT: '#E2572B', 2: '#C9461D', soft: '#FBE3D9' },
        ok: { DEFAULT: '#2F7D4F', soft: '#DDEFE3' },
        warn: { DEFAULT: '#B7791F', soft: '#F6EAD3' },
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        '2xs': ['10.5px', '14px'],
        xs: ['11.5px', '16px'],
        sm: ['12.5px', '18px'],
        base: ['13px', '20px'],
      },
      borderRadius: { DEFAULT: '6px', md: '6px', lg: '8px' },
      boxShadow: {
        pop: '0 1px 0 rgba(28,27,25,.04), 0 12px 32px -8px rgba(28,27,25,.22)',
      },
      transitionDuration: { DEFAULT: '140ms' },
    },
  },
  plugins: [],
} satisfies Config;
