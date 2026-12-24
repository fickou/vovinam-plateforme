/** Couleurs de la maquette : thèmes « Ink » (application) et « Vitrine » */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        app: '#faf8f4', raised: '#ffffff', sunken: '#f3efe7', sidebar: '#0b0f1a',
        ink: { DEFAULT: '#0b0f1a', soft: '#46526e', muted: '#6b7691' },
        line: { DEFAULT: '#e8e2d5', strong: '#c5cbd8' },
        brand: { DEFAULT: '#cc3426', strong: '#962518', subtle: '#fbe4df' },
        secondary: { DEFAULT: '#2e3192', subtle: '#e6e8f7' },
        success: { DEFAULT: '#1f8a5b', subtle: '#ddf3e8' },
        pending: { DEFAULT: '#7d7000', subtle: '#fdf9d0' },
        danger: { DEFAULT: '#b42318', subtle: '#fde4e1' },
        vitrine: { page: '#fbf9f5', sand: '#f4efe6', tint: '#f1f2fa', deep: '#1c1f5c', gold: '#dda824' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Fraunces', 'Georgia', 'serif'],
        vitrine: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      borderRadius: { sm: '6px', md: '10px', lg: '14px', xl: '20px' },
    },
  },
  plugins: [],
};
