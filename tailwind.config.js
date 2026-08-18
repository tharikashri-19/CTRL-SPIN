/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#f8fafc",
        card: "rgba(255, 255, 255, 0.9)",
        surface: "#ffffff",
        gdg: {
          blue: "#4285F4",
          red: "#EA4335",
          yellow: "#FBBC04",
          green: "#34A853",
          dark: "#1e293b",
        }
      },
      fontFamily: {
        sans: ['Google Sans', 'Outfit', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        'gdg-blue': '0 4px 20px rgba(66, 133, 244, 0.15)',
        'gdg-red': '0 4px 20px rgba(234, 67, 53, 0.15)',
        'gdg-yellow': '0 4px 20px rgba(251, 188, 4, 0.15)',
        'gdg-green': '0 4px 20px rgba(52, 168, 83, 0.15)',
        'card-soft': '0 10px 30px -5px rgba(0, 0, 0, 0.05), 0 0 10px rgba(0,0,0,0.02)',
      }
    },
  },
  plugins: [],
}
