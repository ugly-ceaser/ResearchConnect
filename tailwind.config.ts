import type { Config } from 'tailwindcss';

// Tokens come straight from the approved Figma designs.
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        page: '#F8F5FE',
        lav: '#E9DDFF',
        ink: '#272331',
        brand: '#8649D2',
        btn: '#7440BC',
        cream: '#F9F3E7',
        muted: '#625E6E',
        danger: '#C62828',
      },
      fontFamily: {
        sans: ['var(--font-roboto)', 'system-ui', 'sans-serif'],
        logo: ['var(--font-gurajada)', 'serif'],
      },
      borderRadius: { card: '30px', ctl: '10px' },
    },
  },
  plugins: [],
};
export default config;
