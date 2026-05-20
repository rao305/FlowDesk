/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#003d6a',
          700: '#002d50',
          50: '#eaf2f8',
        },
        amber: {
          DEFAULT: '#f47920',
          600: '#d8651a',
          50: '#fff3e8',
        },
        ink: {
          DEFAULT: '#1a2230',
          2: '#4a5667',
        },
        muted: '#6b7682',
        line: '#e4e8ee',
        bg: '#f5f6f8',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'card': '0 1px 2px rgba(15,23,42,0.04), 0 4px 14px rgba(15,23,42,0.06)',
        'card-hover': '0 2px 6px rgba(15,23,42,0.06), 0 10px 22px rgba(15,23,42,0.08)',
      },
    },
  },
  plugins: [],
}
