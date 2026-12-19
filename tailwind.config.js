/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#233C34',
          50: '#EEF3F1',
          100: '#D4E1DC',
          200: '#A9C3B9',
          300: '#7CA395',
          400: '#517F70',
          500: '#355B4E',
          600: '#2A493E',
          700: '#233C34',
          800: '#1B2E28',
          900: '#121F1B',
        },
        gold: {
          DEFAULT: '#C29D68',
          50: '#FAF5EC',
          100: '#F2E5D0',
          200: '#E5CAA1',
          300: '#D5B07A',
          400: '#C29D68',
          500: '#A67F4B',
          600: '#846338',
          700: '#644B2B',
          800: '#45331E',
        },
        ivory: {
          DEFAULT: '#FAF7F2',
          50: '#FFFEFC',
          100: '#FAF7F2',
          200: '#F2ECE2',
          300: '#E8DFCF',
          400: '#DACCB7',
        },
        rose: {
          dusty: '#E8CCCA',
          blush: '#F4E5E4',
          deep: '#C99B97',
          muted: '#B68480',
        },
        charcoal: {
          DEFAULT: '#202020',
          soft: '#3D3D3D',
          muted: '#5D5A55',
          subtle: '#7B766E',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', '"Noto Serif Devanagari"', 'Georgia', 'serif'],
        sans: ['"Inter"', '"Noto Sans Devanagari"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Cormorant Garamond"', '"Noto Serif Devanagari"', 'Georgia', 'serif'],
        script: ['"Great Vibes"', 'cursive'],
        devanagari: ['"Noto Serif Devanagari"', '"Noto Sans Devanagari"', 'serif'],
      },
      boxShadow: {
        stationery: '0 18px 45px -20px rgba(35, 60, 52, 0.22), 0 4px 12px -4px rgba(32, 32, 32, 0.06)',
        card: '0 10px 30px -15px rgba(35, 60, 52, 0.14), 0 2px 6px rgba(32, 32, 32, 0.04)',
        soft: '0 4px 20px -6px rgba(32, 32, 32, 0.08)',
        gold: '0 10px 28px -12px rgba(194, 157, 104, 0.45)',
      },
      borderRadius: {
        stationery: '1.25rem',
        pill: '9999px',
      },
      transitionTimingFunction: {
        luxe: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
