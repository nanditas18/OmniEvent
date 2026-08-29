/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#FDFBF7',         // Sand / Soft Off-White
        creme: {
          DEFAULT: '#F5EFE6',      // Warm Crème
          light: '#FAF6F0',
          dark: '#EAE1D5',
        },
        dusty: {
          DEFAULT: '#E8D3C8',      // Dusty Pink Accent
          dark: '#D8B4A6',
          soft: '#F4EAE4',
        },
        burgundy: {
          DEFAULT: '#5C1D24',      // Deep Burgundy Primary/CTA
          hover: '#46151B',
          light: '#7A2A33',
          dark: '#3A1116',
          soft: '#F8F1F2',
        },
        'rose-clay': {
          DEFAULT: '#8C7A70',      // Muted text & secondary borders
          light: '#A6968C',
          dark: '#6E5F56',
        },
        'rose-border': {
          DEFAULT: '#D1C7BD',      // Card borders & subtle dividers
          dark: '#B8ABA0',
        },
      },
      fontFamily: {
        serif: ['"Instrument Serif"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Manrope"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        'warm-sm': '0 2px 8px -2px rgba(92, 29, 36, 0.05), 0 1px 4px -1px rgba(140, 122, 112, 0.08)',
        'warm': '0 4px 20px -4px rgba(92, 29, 36, 0.08), 0 2px 8px -2px rgba(140, 122, 112, 0.12)',
        'warm-lg': '0 12px 32px -8px rgba(92, 29, 36, 0.12), 0 4px 16px -4px rgba(140, 122, 112, 0.15)',
        'warm-inner': 'inset 0 2px 4px 0 rgba(92, 29, 36, 0.04)',
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      }
    },
  },
  plugins: [],
}
