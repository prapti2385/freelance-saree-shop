import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        // SareeFlow palette: Deep Blue, Dusty Blue, Powder Blue, Cloud White
        brand: {
          50: '#F3F8FC',
          100: '#E6F0F8',
          200: '#C4D8E7',
          300: '#A3C1D8',
          400: '#779DBB',
          500: '#537FA3',
          600: '#3C6487',
          700: '#294A68',
          800: '#1F3950',
          900: '#162A3C',
          950: '#0E1C2A',
        },
        ink: '#162A3C',
        gold: '#B9894A',
      },
      fontFamily: {
        sans: ['var(--font-karla)', 'system-ui', 'sans-serif'],
        display: ['var(--font-fraunces)', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(16,42,67,0.04), 0 8px 24px -12px rgba(16,42,67,0.14)',
        lift: '0 2px 4px rgba(16,42,67,0.05), 0 16px 40px -16px rgba(16,42,67,0.24)',
        sheet: '0 -8px 40px -8px rgba(16,42,67,0.25)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      keyframes: {
        'slide-up': {
          '0%': { transform: 'translateY(16px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'sheet-in': {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'slide-up': 'slide-up 0.25s ease-out both',
        'fade-in': 'fade-in 0.2s ease-out both',
        'sheet-in': 'sheet-in 0.28s cubic-bezier(0.32, 0.72, 0, 1) both',
      },
    },
  },
  plugins: [],
};

export default config;
