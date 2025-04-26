/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.{js,jsx,ts,tsx}', './screens/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        red: {
          400: '#f87171',
          600: '#dc2626',
        },
        green: {
          500: '#22c55e',
        },
      },
    },
  },
  plugins: [],
};