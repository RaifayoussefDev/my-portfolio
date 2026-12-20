/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#000000',
          900: '#070708',
          850: '#0a0a0c',
          800: '#0e0f12',
          700: '#15171c',
          600: '#1d2027',
        },
        circuit: '#00C2FF',
        circuitDim: '#0090c2',
        circuitDeep: '#062a36',
        offwhite: '#eef1f6',
        mute: '#888d99',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'Inter', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      backgroundImage: {
        grid: 'linear-gradient(rgba(0,194,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(0,194,255,0.06) 1px, transparent 1px)',
      },
      boxShadow: {
        glow: '0 0 24px rgba(0,194,255,0.35)',
        glowLg: '0 0 70px rgba(0,194,255,0.22)',
      },
      animation: {
        breathe: 'breathe 4.5s ease-in-out infinite',
        scanline: 'scanline 1.1s ease-in-out infinite alternate',
        laser: 'laser .65s ease-in-out both',
        truckin: 'truckin 1.1s cubic-bezier(.16,1,.3,1)',
        blink: 'blink 1s steps(2, start) infinite',
        scan: 'scan 6s linear infinite',
        marquee: 'marquee 40s linear infinite',
        marqueeReverse: 'marquee 40s linear infinite reverse',
      },
      keyframes: {
        breathe: {
          '0%, 100%': { opacity: 0.5 },
          '50%': { opacity: 1 },
        },
        scanline: {
          '0%': { top: '-10%' },
          '100%': { top: '88%' },
        },
        laser: {
          '0%': { left: '0%' },
          '100%': { left: '98%' },
        },
        truckin: {
          '0%': { transform: 'translateX(-150px)' },
          '100%': { transform: 'translateX(128px)' },
        },
        blink: {
          '0%, 100%': { opacity: 1 },
          '50%': { opacity: 0 },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
      },
    },
  },
  plugins: [],
}
