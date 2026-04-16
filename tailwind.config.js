/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        mono: ['"Space Mono"', 'monospace'],
        display: ['"Barlow Condensed"', 'sans-serif'],
      },
      colors: {
        brand: {
          orange: '#ff6b35',
          cyan: '#00e5cc',
          dim: '#1a1a24',
          surface: '#12121a',
          border: '#2a2a3a',
          muted: '#55556a',
        }
      }
    },
  },
  plugins: [],
}
