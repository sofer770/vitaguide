/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: { sans: ['"Heebo Variable"', 'Heebo', 'system-ui', 'Arial', 'sans-serif'] },
      colors: {
        sage: { 50: '#f3f8f5', 100: '#e3efe8', 200: '#c7dfd1', 300: '#a2c8b2', 400: '#7aac90', 500: '#5a9074', 600: '#46755d', 700: '#3a5e4c', 800: '#314c3f', 900: '#2a4035' },
        teal: { 50: '#effcfa', 100: '#c9f5ef', 200: '#94eadf', 300: '#58d6ca', 400: '#2ab9b0', 500: '#159b95', 600: '#0f7c79', 700: '#106362', 800: '#124f4f', 900: '#134242' },
        navy: { 50: '#f0f6f9', 100: '#d9e8ef', 200: '#b3d0de', 300: '#7fadc3', 400: '#4a83a0', 500: '#2f6683', 600: '#24506a', 700: '#1c4157', 800: '#0f3a4a', 900: '#0a2633', 950: '#061821' },
      },
      boxShadow: { card: '0 1px 2px rgba(15,58,74,.06), 0 6px 20px -8px rgba(15,58,74,.15)', lift: '0 10px 30px -10px rgba(15,58,74,.30)' },
      borderRadius: { '2xl': '1.1rem', '3xl': '1.6rem' },
      keyframes: { fadeUp: { '0%': { opacity: 0, transform: 'translateY(8px)' }, '100%': { opacity: 1, transform: 'none' } } },
      animation: { 'fade-up': 'fadeUp .35s ease-out both' },
    },
  },
  plugins: [],
}
