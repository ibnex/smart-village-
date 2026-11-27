/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#EEF2F7',
          100: '#D9E3EE',
          200: '#B5C8DC',
          600: '#274C74',
          700: '#1D3E61',
          800: '#16324F',
          900: '#10263D'
        },
        marigold: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          200: '#FDE68A',
          500: '#F59E0B',
          600: '#D97706',
          700: '#B45309'
        },
        civicGreen: {
          50: '#ECFDF3',
          100: '#D1FADF',
          600: '#16A34A',
          700: '#15803D',
          800: '#166534'
        },
        civicTeal: {
          50: '#E8F4F6',
          100: '#C9E5EA',
          600: '#1E7A89',
          700: '#166370'
        },
        canvas: '#F6F5F0',
        surface: '#FFFFFF',
        subtle: '#EFECE3',
        border: '#DFD9CC',
        ink: {
          primary: '#152230',
          secondary: '#4B5B6B',
          muted: '#6B7B8C'
        }
      },
      boxShadow: {
        civic: '0 1px 2px rgba(16, 38, 61, 0.05), 0 1px 1px rgba(16, 38, 61, 0.03)',
        'civic-md': '0 4px 12px -2px rgba(16, 38, 61, 0.08), 0 2px 4px -2px rgba(16, 38, 61, 0.04)'
      },
      fontFamily: {
        sans: ['Inter', '"Noto Sans Devanagari"', '"Noto Sans Kannada"', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', '"Noto Sans Devanagari"', '"Noto Sans Kannada"', 'system-ui', 'sans-serif']
      },
      borderRadius: {
        civic: '0.625rem'
      }
    }
  },
  plugins: []
};
