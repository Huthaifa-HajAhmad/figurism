import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: 'var(--color-canvas)',
        surface: 'var(--color-surface)',
        'surface-elevated': 'var(--color-surface-elevated)',
        border: 'var(--color-border)',
        'border-strong': 'var(--color-border-strong)',
        text: {
          primary: 'var(--color-text-primary)',
          secondary: 'var(--color-text-secondary)',
          tertiary: 'var(--color-text-tertiary)',
          inverse: 'var(--color-text-inverse)',
        },
        accent: {
          DEFAULT: 'var(--color-accent)',
          hover: 'var(--color-accent-hover)',
          light: 'var(--color-accent-light)',
          subtle: 'var(--color-accent-subtle)',
        },
        success: 'var(--color-success)',
        warning: 'var(--color-warning)',
        error: 'var(--color-error)',
        info: 'var(--color-info)',
      },
      fontFamily: {
        display: ['var(--font-dm-serif-display)', 'Georgia', 'serif'],
        body: ['var(--font-dm-sans)', 'system-ui', 'sans-serif'],
        data: ['var(--font-jetbrains-mono)', 'monospace'],
      },
      fontSize: {
        display: ['32px', { lineHeight: '1.2' }],
        h1: ['24px', { lineHeight: '1.3' }],
        h2: ['20px', { lineHeight: '1.3' }],
        h3: ['16px', { lineHeight: '1.4' }],
        body: ['14px', { lineHeight: '1.5' }],
        'body-sm': ['13px', { lineHeight: '1.5' }],
        caption: ['12px', { lineHeight: '1.5' }],
        data: ['13px', { lineHeight: '1.4' }],
        'data-sm': ['11px', { lineHeight: '1.4' }],
      },
      borderRadius: {
        xs: '4px',
        sm: '6px',
        md: '8px',
        lg: '12px',
        xl: '16px',
      },
      spacing: {
        84: '21rem',
      },
      backdropBlur: {
        xs: '4px',
      },
      boxShadow: {
        '2xs': '0 1px 1px rgba(26, 25, 24, 0.04)',
        '2xl': '0 25px 50px rgba(26, 25, 24, 0.18)',
        xs: '0 1px 2px rgba(26, 25, 24, 0.04)',
        sm: '0 1px 3px rgba(26, 25, 24, 0.06), 0 1px 2px rgba(26, 25, 24, 0.04)',
        md: '0 4px 6px rgba(26, 25, 24, 0.06), 0 2px 4px rgba(26, 25, 24, 0.04)',
        lg: '0 10px 15px rgba(26, 25, 24, 0.08), 0 4px 6px rgba(26, 25, 24, 0.04)',
        xl: '0 20px 25px rgba(26, 25, 24, 0.10), 0 8px 10px rgba(26, 25, 24, 0.04)',
      },
    },
  },
  plugins: [],
};

export default config;
