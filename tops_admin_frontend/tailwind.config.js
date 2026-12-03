/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          bg: '#0b0f17',       // Main deep charcoal / dark slate background
          sidebar: '#070a0f',  // Slightly darker sidebar
          card: '#111726',     // Card surface
          cardHover: '#161f33',// Card hover
          border: '#1e293b',   // Dark border
          borderLight: '#334155', // Active/focus border
          input: '#0d131f',    // Input fields
          muted: '#94a3b8',    // Muted text
          subtle: '#64748b',   // Subtle text
        },
        navy: {
          800: '#1e293b',
          850: '#0f172a',
          900: '#0b1120',
          950: '#060913',
        },
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        }
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
