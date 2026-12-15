/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#7027C8',
        secondary: '#452078',
        'light-purple': '#E6D6FF',
        background: '#F8F7FC',
        card: '#FFFFFF',
        accent: '#B58AE8',
        'main-text': '#25213A',
        'secondary-text': '#77738A',
        success: '#16A34A',
        warning: '#F59E0B',
        error: '#DC2626',
      },
      fontFamily: {
        heading: ['Poppins', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(37, 33, 58, 0.06)',
        card: '0 1px 3px rgba(37, 33, 58, 0.05), 0 8px 24px -4px rgba(112, 39, 200, 0.06)',
      },
    },
  },
  plugins: [],
};
