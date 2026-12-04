/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: '#F5F5F2',
        surface: '#FFFFFF',
        ink: '#0C1110',
        'ink-soft': '#4A524F',
        line: '#E4E4DF',
        mint: '#D9F4C7',
        forest: '#2E5B3C',
        danger: '#B3261E',
        warn: {
          DEFAULT: '#FFF1D6',
          text: '#8A5300',
        },
      },
      fontFamily: {
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 500ms ease-out both',
      },
    },
  },
  plugins: [],
}
