/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        // Modo Claro Base
        background: '#FFFFFF',
        foreground: '#1E1E1E',
        card: {
          DEFAULT: '#FFFFFF',
          foreground: '#1E1E1E',
        },
        popover: {
          DEFAULT: '#FFFFFF',
          foreground: '#1E1E1E',
        },
        
        // Colores de marca HoneyBalance
        primary: {
          DEFAULT: '#F6C667',
          foreground: '#1E1E1E',
        },
        secondary: {
          DEFAULT: '#C9D6A5',
          foreground: '#1E1E1E',
        },
        accent: {
          DEFAULT: '#EBA94E',
          foreground: '#1E1E1E',
        },
        peach: '#FFD8A9',
        
        // UI
        muted: {
          DEFAULT: '#F5F5F5',
          foreground: '#6B7280',
        },
        destructive: {
          DEFAULT: '#DC2626',
          foreground: '#FFFFFF',
        },
        border: 'rgba(0, 0, 0, 0.1)',
        input: 'rgba(0, 0, 0, 0.05)',
        ring: '#F6C667',
        
        // Grays adicionales
        gray: {
          50: '#F9FAFB',
          100: '#F3F4F6',
          200: '#E5E7EB',
          300: '#D1D5DB',
          400: '#9CA3AF',
          500: '#6B7280',
          600: '#4B5563',
          700: '#374151',
          800: '#1F2937',
          900: '#1E1E1E',
        },
      },
      borderRadius: {
        lg: '0.75rem',
        md: '0.5rem',
        sm: '0.25rem',
      },
      fontFamily: {
        sans: ['Inter', 'Poppins', 'sans-serif'],
      },
      boxShadow: {
        'peach': '0 10px 40px rgba(255, 216, 169, 0.3)',
        'peach-sm': '0 4px 12px rgba(255, 216, 169, 0.2)',
      },
    },
  },
  plugins: [],
};

