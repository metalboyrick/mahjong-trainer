/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        // Heritage serif for display — evokes a real parlour, not a SaaS dashboard.
        display: ['Marcellus', 'Georgia', 'serif'],
        // Clean humanist grotesk for UI chrome.
        sans: ['"Spline Sans"', 'system-ui', 'sans-serif'],
        // Mono for tile counts, scores, faan numbers.
        mono: ['"Spline Sans Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        // Deep baize / felt table surface.
        felt: {
          900: '#0c2a22',
          800: '#11362b',
          700: '#164034',
          600: '#1d4d3f',
          500: '#266152',
        },
        // Warm bone / ivory — the tile body & light text.
        bone: {
          50: '#fbf8f0',
          100: '#f4eedd',
          200: '#e7dcc2',
          300: '#d4c4a0',
        },
        // Lacquer wood — table rim, panels.
        lacquer: {
          900: '#1a120b',
          800: '#241811',
          700: '#322114',
        },
        // Single restrained accent: aged brass / gold — turn marker, claims, CTAs.
        brass: {
          400: '#d9b25f',
          500: '#c9a24c',
          600: '#a9853a',
        },
        // Functional reds (dragon red / discard danger) kept muted.
        cinnabar: '#9a3b2e',
      },
      boxShadow: {
        // A tile resting on felt: soft contact shadow + crisp body edge.
        tile: '0 1px 0 0 rgba(0,0,0,0.18), 0 4px 8px -2px rgba(0,0,0,0.45)',
        'tile-raised':
          '0 2px 0 0 rgba(0,0,0,0.18), 0 12px 20px -6px rgba(0,0,0,0.55)',
        panel: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 18px 40px -20px rgba(0,0,0,0.7)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pop-in': {
          '0%': { opacity: '0', transform: 'scale(0.92)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'glow-pulse': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(201,162,76,0.0)' },
          '50%': { boxShadow: '0 0 0 4px rgba(201,162,76,0.25)' },
        },
        // Opacity-only entrance for absolutely-positioned coachmarks, so the
        // animation never overrides their JS-computed top/left placement.
        'coach-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.4s cubic-bezier(0.16,1,0.3,1) both',
        'pop-in': 'pop-in 0.28s cubic-bezier(0.16,1,0.3,1) both',
        'glow-pulse': 'glow-pulse 2.2s ease-in-out infinite',
        'coach-in': 'coach-in 0.25s ease-out both',
      },
    },
  },
  plugins: [],
};
