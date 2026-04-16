/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        "spotify-green": '#1ed760',
        "near-black": '#121212',
        "dark-surface": '#181818',
        "mid-dark": '#1f1f1f',
        "silver": '#b3b3b3',
        "mainBackgroundColor": '#121212',
        "columnBackgroundColor": '#181818'
      }
    },
  },
  plugins: [],
}
