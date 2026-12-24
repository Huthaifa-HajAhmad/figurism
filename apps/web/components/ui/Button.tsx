import React from 'react';

const VARIANTS = {
  /** The one main action of a page or a panel. */
  primary: 'bg-accent text-text-inverse hover:bg-accent-hover',
  secondary: 'bg-surface-elevated text-text-primary border border-border-strong hover:bg-accent-light',
  /** For actions that should not draw attention. */
  quiet: 'text-text-secondary hover:bg-accent-light hover:text-text-primary',
  /** For actions that remove data. */
  danger: 'bg-error text-text-inverse hover:opacity-90',
};

const SIZES = { sm: 'h-8 px-3 text-xs', md: 'h-9 px-4 text-sm' };

export type ButtonVariant = keyof typeof VARIANTS;
export type ButtonSize = keyof typeof SIZES;

/** The look of a button. A link that looks like a button uses it directly. */
export function buttonClass(variant: ButtonVariant = 'secondary', size: ButtonSize = 'sm') {
  return `inline-flex items-center justify-center gap-1.5 rounded-md font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]}`;
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({ variant, size, className = '', ...props }: ButtonProps) {
  return <button type="button" className={`${buttonClass(variant, size)} ${className}`} {...props} />;
}
