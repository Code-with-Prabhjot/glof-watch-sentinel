/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        warm: {
          bg: '#FAF8F5',
          surface: '#F4F0E8',
          card: '#FFFFFF',
          border: '#E5E0D8',
          dark: '#2D2A26',
          muted: '#6B665E',
        },
        terracotta: {
          DEFAULT: '#D96B43',
          hover: '#C45A32',
          light: '#FBF2ED',
          border: '#F4D3C5',
        },
        ink: {
          DEFAULT: '#2D2A26',
          light: '#4B4742',
        },
        taupe: {
          DEFAULT: '#6B665E',
          light: '#9E988F',
        },
        hydro: {
          DEFAULT: '#2563EB',
          light: '#EFF6FF',
        }
      },
      boxShadow: {
        'warm': '0 1px 3px rgba(0, 0, 0, 0.04)',
        'warm-md': '0 4px 12px rgba(0, 0, 0, 0.05)',
        'warm-lg': '0 12px 24px rgba(0, 0, 0, 0.06)',
      }
    },
  },
  plugins: [],
}
