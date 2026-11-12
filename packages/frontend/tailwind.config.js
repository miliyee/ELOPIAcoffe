/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Professional Orange Brand Color System
        // Using orange as the primary brand color throughout the app
        primary: {
          50: '#FFF7ED',   // Lightest orange
          100: '#FFEDD5',  // Very light orange
          200: '#FED7AA',  // Light orange
          300: '#FDBA74',  // Medium light orange
          400: '#FB923C',  // Medium orange
          500: '#F97316',  // Main brand orange
          600: '#EA580C',  // Deep orange
          700: '#C2410C',  // Dark orange
          800: '#9A3412',  // Darker orange
          900: '#7C2D12',  // Darkest orange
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
        'orange-lg': '0 10px 15px -3px rgba(234, 88, 12, 0.3)',
      },
    },
  },
  plugins: [],
}
