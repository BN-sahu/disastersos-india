/** @type {import('tailwindcss').Config} */
export default {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#0B1B2B', // Storm Ink — primary background
          surface: '#142838', // Deep Slate — cards/panels
          border: '#24405A',
        },
        amber: {
          signal: '#F5A623', // Radar Amber — primary accent / brand
        },
        siren: '#E13438', // critical / SOS red
        paddy: '#4C9A6A', // verified / safe green
        mist: '#E7EDF3', // primary text on dark
        fog: '#9FB0C0', // muted text on dark
        severity: {
          very_low: '#4C9A6A',
          low: '#8FBF6B',
          medium: '#F5A623',
          high: '#EF7B2E',
          critical: '#E13438',
          extreme: '#8E1F2B',
        },
      },
      fontFamily: {
        display: ['"Barlow Condensed"', 'sans-serif'],
        body: ['"IBM Plex Sans"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      animation: {
        'radar-sweep': 'radar-sweep 3.5s linear infinite',
        'pulse-slow': 'pulse 2.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        'radar-sweep': {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
      },
    },
  },
  plugins: [],
};
