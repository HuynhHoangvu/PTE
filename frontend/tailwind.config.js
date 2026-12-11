/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          // Kangaroo Soft Playful
          gold:          '#1F7F4D',
          'gold-bright':   '#A7E4B4',
          'gold-light':    '#D7F2DA',
          'gold-soft':     '#EAF8E9',

          yellow:        '#A7E4B4',
          'yellow-deep': '#1F7F4D',
          'yellow-light':'#D7F2DA',
          'yellow-soft': '#EAF8E9',

          orange:        '#17653D',
          'orange-light':'#E0F1E6',
          'orange-deep': '#125332',

          black:  '#17352A',
          dark:   '#17352A',
          dark2:  '#1B4132',
          dark3:  '#315D48',

          charcoal: '#1B4132',
          'charcoal-deep': '#142D22',

          cream:  '#F5FBF5',
          primary: '#1F7F4D',
          ink: '#17352A',
          mint: '#EAF8E9',
          orangeMascot: '#F79C4A',
          mascotCream: '#FFE3C8',
          sunshine: '#FFD166',
          sky: '#BFE6FF',
          speaking: '#FDE8E7',
          writing: '#FFF3D6',
          reading: '#E8F1FF',
          listening: '#F1EAFE',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Nunito', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'gold-sm': 'none',
        'gold-md': 'none',
        'gold-lg': 'none',
        'card':    '0 4px 14px rgba(23,53,42,0.055)',
      },
      animation: {
        'wave':              'wave 1.2s ease-in-out infinite',
        'pulse-ring':        'pulseRing 1.2s ease-out infinite',
        'blink':             'blink 1s ease-in-out infinite',
        'shimmer':           'shimmer 2s linear infinite',
        'float':             'float 3s ease-in-out infinite',
        'fade-in':           'fadeIn 0.45s ease-out both',
        'fade-in-up':        'fadeInUp 0.55s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in-down':      'fadeInDown 0.45s ease-out both',
        'completion-burst':  'completionBurst 0.45s cubic-bezier(0.22, 1, 0.36, 1) both',
        'score-in':          'scoreIn 0.6s cubic-bezier(0.22, 1, 0.36, 1) both',
        'tab-bounce':        'tabBounce 0.3s cubic-bezier(0.22, 1, 0.36, 1) both',
      },
      keyframes: {
        wave:      { '0%,100%': { height: '8px' }, '50%': { height: '24px' } },
        pulseRing: { '0%': { transform: 'scale(0.8)', opacity: '0.8' }, '100%': { transform: 'scale(1.4)', opacity: '0' } },
        blink:     { '0%,100%': { opacity: '1' }, '50%': { opacity: '0.3' } },
        shimmer:   { '0%': { backgroundPosition: '-200% center' }, '100%': { backgroundPosition: '200% center' } },
        float:     { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } },
        fadeIn:    { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        fadeInUp:  {
          '0%':   { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeInDown: {
          '0%':   { opacity: '0', transform: 'translateY(-10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        completionBurst: {
          '0%':   { transform: 'scale(0.6)', opacity: '0' },
          '60%':  { transform: 'scale(1.12)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        scoreIn: {
          '0%':   { opacity: '0', transform: 'translateY(8px) scale(0.9)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        tabBounce: {
          '0%':   { transform: 'translateY(0)' },
          '40%':  { transform: 'translateY(-4px)' },
          '100%': { transform: 'translateY(0)' },
        },
      }
    }
  },
  plugins: [],
  safelist: [
    'pb-safe', 'pt-safe',
    { pattern: /animate-(fade-in|fade-in-up|fade-in-down|float|shimmer|wave|pulse-ring|completion-burst|score-in|tab-bounce)/ },
  ],
}
