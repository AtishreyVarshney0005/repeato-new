/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: { 50: '#FFF4EA', 100: '#FFE6CC', 200: '#FFCB99', 400: '#FF9A40', 500: '#FF7A00', 600: '#E66D00', 700: '#B85700' },
        ink: { DEFAULT: '#0F0F0F', 800: '#1A1A1A', 700: '#262626' },
        muted: '#6B7280',
        canvas: '#F5F5F5',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        logo: ['Sora', 'Inter', 'sans-serif'],
        heading: ['Space Grotesk', 'Inter', 'sans-serif'],
        button: ['Poppins', 'Inter', 'sans-serif'],
      },
      boxShadow: { card: '0 1px 2px rgba(16,24,40,.04), 0 4px 16px rgba(16,24,40,.06)' },
    },
  },
  plugins: [],
};
