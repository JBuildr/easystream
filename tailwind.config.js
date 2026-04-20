/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        twitch: {
          DEFAULT: '#9146FF',
          dark: '#772CE8',
          light: '#BF94FF'
        }
      }
    }
  },
  plugins: []
}
