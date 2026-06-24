import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        chat: {
          bg: '#f3f4f6',
          user: '#22c55e',
          assistant: '#ffffff',
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
