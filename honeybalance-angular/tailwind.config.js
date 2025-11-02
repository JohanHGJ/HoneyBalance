/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        background: '#0F0F0F',
        foreground: '#F9F9F9',
        primary: '#FFD8A9',
        secondary: '#C9D6A5',
        accent: '#EBA94E',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
