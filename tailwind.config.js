/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        amazon: {
          50: '#FFF8F0',
          100: '#FFEDD5',
          200: '#FED7AA',
          300: '#FDBA74',
          400: '#FB923C',
          500: '#FF9900',
          600: '#EA8C00',
          700: '#C07600',
          800: '#975F00',
          900: '#7A4D00',
        },
        amazonBlue: {
          50: '#E8F4F9',
          100: '#D1E9F3',
          200: '#A3D3E7',
          300: '#75BDDB',
          400: '#47A7CF',
          500: '#146EB4',
          600: '#105890',
          700: '#0C426C',
          800: '#082C48',
          900: '#041624',
        },
      },
    },
  },
  plugins: [],
}
