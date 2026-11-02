/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Professional Brown/Amber Brand Color System
        // Using amber as the primary brand color throughout the app
        primary: {
          50: '#FFFBEB',   // Lightest amber
          100: '#FEF3C7',  // Very light amber
          200: '#FDE68A',  // Light amber
          300: '#FCD34D',  // Medium light amber
          400: '#FBBF24',  // Medium amber
          500: '#F59E0B',  // Main brand amber
          600: '#D97706',  // Deep amber
          700: '#B45309',  // Dark amber (matches navigation)
          800: '#92400E',  // Darker amber
          900: '#78350F',  // Darkest amber
        },
        // Keep gray for neutral elements
        // Red for errors/danger only
        // Green for success only
      },
      borderRadius: {
        lg: '0.5rem',
        xl: '0.75rem',
      },
      boxShadow: {
        sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        md: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
        'amber-lg': '0 10px 15px -3px rgba(217, 119, 6, 0.3)',
      },
    },
  },
  plugins: [],
}
