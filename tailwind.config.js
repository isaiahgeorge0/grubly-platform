/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html",
    "./*.{js,jsx,ts,tsx}",
    "./**/*.{js,jsx,ts,tsx}"
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        heading: ['"Plus Jakarta Sans"', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
      colors: {
        transparent: 'transparent',
        current: 'currentColor',
        white: '#FFFFFF',
        black: '#000000',
        'primary-green': '#138347', // CTA deep green
        'accent-green': '#28C76F',  // vibrant green
        'cream-bg': '#FFF9E6',      // creamy background
        'charcoal': '#2E2E2E',
        'soft-grey': '#F6F6F6',
      },
    },
  },
  plugins: [],
}
