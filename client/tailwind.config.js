/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          orange: 'var(--cb-accent, #FF5500)',
          'orange-hover': 'var(--cb-accent-hover, #FF4000)',
          'orange-glow': 'rgba(255, 85, 0, 0.25)',
          'orange-subtle': 'var(--cb-primary-soft, rgba(255, 85, 0, 0.1))',
          silver: '#94A3B8',
          metallic: '#CBD5E1',
          dark: 'var(--cb-bg)',
          surface: 'var(--cb-surface)',
          card: 'var(--cb-card)',
          border: 'var(--cb-line-2)',
          cardLight: '#FFFFFF',
          surfaceLight: '#F8FAFC',
          borderLight: '#E2E8F0'
        }
      },
      fontFamily: {
        sans: ['Urbanist', 'Plus Jakarta Sans', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
        display: ['Urbanist', 'Outfit', 'sans-serif']
      },
      boxShadow: {
        'glow': '0 0 25px -5px rgba(255, 85, 0, 0.3)',
        'glow-sm': '0 0 15px -3px rgba(255, 85, 0, 0.2)',
        'card-dark': 'var(--cb-shadow)',
      }
    },
  },
  plugins: [],
};
