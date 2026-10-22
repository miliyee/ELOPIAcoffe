/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // ELOPIA Coffee Brand Colors - Inspired by Logo
        coffee: {
          50: '#FAF6F0',   // Lightest cream
          100: '#F5F1E8',  // Cream
          200: '#E8DCC8',  // Light beige
          300: '#C4A57B',  // Light coffee
          400: '#A0826D',  // Medium coffee
          500: '#8B5A3C',  // Warm coffee
          600: '#5D3A1A',  // Rich coffee brown (primary)
          700: '#4A2C1A',  // Deep coffee
          800: '#3D2416',  // Darker coffee
          900: '#2A1810',  // Darkest coffee
        },
        leaf: {
          50: '#F0F9F4',   // Lightest green
          100: '#D1F4DD',  // Light green
          200: '#A7E9C0',  // Soft green
          300: '#6FD89C',  // Medium green
          400: '#4CAF50',  // Fresh green (secondary)
          500: '#2E7D32',  // Deep green
          600: '#1B5E20',  // Forest green
          700: '#0D4715',  // Dark forest
          800: '#083A11',  // Darker green
          900: '#042A0C',  // Darkest green
        },
        cherry: {
          50: '#FFEBEE',   // Light pink
          100: '#FFCDD2',  // Soft red
          200: '#EF9A9A',  // Light red
          300: '#E57373',  // Medium red
          400: '#EF5350',  // Bright red
          500: '#C62828',  // Cherry red (accent)
          600: '#B71C1C',  // Deep red
          700: '#8E0000',  // Dark red
          800: '#6A0000',  // Darker red
          900: '#4A0000',  // Darkest red
        },
        // Keep primary as coffee brown
        primary: {
          50: '#FAF6F0',
          100: '#F5F1E8',
          200: '#E8DCC8',
          300: '#C4A57B',
          400: '#A0826D',
          500: '#5D3A1A',  // Main coffee brown
          600: '#4A2C1A',
          700: '#3D2416',
          800: '#2A1810',
          900: '#1A0F0A',
        },
        // Keep accent as green
        accent: {
          50: '#F0F9F4',
          100: '#D1F4DD',
          200: '#A7E9C0',
          300: '#6FD89C',
          400: '#4CAF50',  // Fresh green
          500: '#2E7D32',
          600: '#1B5E20',
          700: '#0D4715',
          800: '#083A11',
          900: '#042A0C',
        },
      },
      borderRadius: {
        lg: '0.5rem',
        xl: '0.75rem',
      },
      boxShadow: {
        sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        md: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
      },
    },
  },
  plugins: [],
}
