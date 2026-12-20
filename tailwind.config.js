/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        parchment: {
          50: '#fdfbf6',
          100: '#f7f1e3',
          200: '#eee3cb',
          300: '#e0cfa9',
          400: '#c9b07f',
        },
        loam: {
          50: '#f5f1ec',
          100: '#e6ddd2',
          200: '#cbbca9',
          300: '#a99379',
          400: '#856c50',
          500: '#664f38',
          600: '#4e3b29',
          700: '#3a2b1d',
          800: '#2a1f15',
          900: '#1c140d',
        },
        leaf: {
          50: '#f1f8ef',
          100: '#deefd9',
          200: '#bddfb4',
          300: '#8fc882',
          400: '#5da84e',
          500: '#3d8931',
          600: '#2e6b25',
          700: '#24521e',
          800: '#1c4018',
          900: '#122c10',
        },
        water: {
          50: '#eef8fa',
          100: '#d5eef3',
          200: '#addce6',
          300: '#76c2d3',
          400: '#3ea0b5',
          500: '#238297',
          600: '#1c687a',
          700: '#1a5362',
          800: '#18424e',
          900: '#112e37',
        },
        terra: {
          50: '#fcf3ee',
          100: '#f6dfd2',
          200: '#ecbfa5',
          300: '#de956d',
          400: '#cb6f41',
          500: '#b5542c',
          600: '#944020',
          700: '#733118',
        },
        harvest: {
          50: '#fdf8ea',
          100: '#faecc4',
          200: '#f4d685',
          300: '#ecb946',
          400: '#d89b21',
          500: '#b87d14',
          600: '#925f0f',
        }
      },
      fontFamily: {
        serif: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      animation: {
        'drop-fall': 'dropFall 1.15s cubic-bezier(0.35, 0, 0.25, 1) infinite',
        'sway-gentle': 'swayGentle 4.5s ease-in-out infinite alternate',
        'mist-drift': 'mistDrift 12s ease-in-out infinite alternate',
        'fade-in': 'fadeIn 0.35s ease-out',
        'rain-streak': 'rainStreak 1.4s linear infinite',
      },
      keyframes: {
        dropFall: {
          '0%': { transform: 'translateY(-14px) scale(0.75)', opacity: '0' },
          '25%': { opacity: '1' },
          '88%': { transform: 'translateY(145px) scale(1.05)', opacity: '0.95' },
          '100%': { transform: 'translateY(160px) scale(1.5, 0.35)', opacity: '0' },
        },
        swayGentle: {
          '0%': { transform: 'rotate(-1.2deg)' },
          '100%': { transform: 'rotate(1.2deg)' },
        },
        mistDrift: {
          '0%': { transform: 'translateX(-3%)' },
          '100%': { transform: 'translateX(3%)' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        rainStreak: {
          '0%': { transform: 'translateY(-30px)', opacity: '0' },
          '20%': { opacity: '0.45' },
          '80%': { opacity: '0.35' },
          '100%': { transform: 'translateY(110vh)', opacity: '0' },
        }
      }
    },
  },
  plugins: [],
}
