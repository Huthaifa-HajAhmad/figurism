import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./components/**/*.{ts,tsx}', './app/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Below these widths the workspace becomes tighter, and then puts its panels below the figure.
      screens: { tablet: '861px', laptop: '1101px' },
      colors: {
        desk: 'var(--color-desk)',
        canvas: 'var(--color-canvas)',
        surface: { DEFAULT: 'var(--color-surface)', elevated: 'var(--color-surface-elevated)' },
        border: { DEFAULT: 'var(--color-border)', strong: 'var(--color-border-strong)' },
        text: {
          primary: 'var(--color-text-primary)',
          secondary: 'var(--color-text-secondary)',
          inverse: 'var(--color-text-inverse)',
        },
        accent: {
          DEFAULT: 'var(--color-accent)',
          hover: 'var(--color-accent-hover)',
          light: 'var(--color-accent-light)',
          subtle: 'var(--color-accent-subtle)',
        },
        warning: { DEFAULT: 'var(--color-warning)', light: 'var(--color-warning-light)', border: 'var(--color-warning-border)' },
        error: { DEFAULT: 'var(--color-error)', light: 'var(--color-error-light)', border: 'var(--color-error-border)' },
        success: { DEFAULT: 'var(--color-success)', light: 'var(--color-success-light)' },
        sky: 'var(--color-sky)',
        butter: 'var(--color-butter)',
        coral: 'var(--color-coral)',
        lilac: 'var(--color-lilac)',
      },
      fontFamily: {
        sans: ['var(--font-text)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-data)', 'monospace'],
      },
      fontSize: {
        h1: ['28px', { lineHeight: '1.2' }],
        h2: ['18px', { lineHeight: '1.3' }],
        sm: ['14px', { lineHeight: '1.5' }],
        xs: ['13px', { lineHeight: '1.45' }],
        caption: ['12px', { lineHeight: '1.45' }],
      },
      borderRadius: { xs: '4px', sm: '6px', md: '8px', lg: '12px' },
      boxShadow: {
        sm: '0 1px 2px rgba(30, 45, 48, 0.10)',
        md: '0 1px 2px rgba(30, 45, 48, 0.08), 0 8px 24px -12px rgba(30, 45, 48, 0.35)',
        lg: '0 1px 2px rgba(30, 45, 48, 0.10), 0 18px 44px -20px rgba(30, 45, 48, 0.45)',
        /** For tools that float above the figure. */
        float: '0 0 0 1px rgba(35, 50, 53, 0.07), 0 12px 34px -12px rgba(30, 45, 48, 0.42)',
      },
    },
  },
  plugins: [],
};

export default config;
