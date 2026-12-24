import React from 'react';

const TONES = {
  neutral: 'bg-surface text-text-secondary',
  accent: 'bg-accent-light text-accent-hover',
  success: 'bg-success-light text-success',
  warning: 'bg-warning-light text-warning',
  error: 'bg-error-light text-error',
};

interface BadgeProps {
  tone?: keyof typeof TONES;
  className?: string;
  children: React.ReactNode;
}

/** A short fact about the thing next to it, such as a type or a number of rows. */
export function Badge({ tone = 'neutral', className = '', children }: BadgeProps) {
  return (
    <span className={`inline-flex flex-shrink-0 items-center gap-1 rounded-xs px-2 py-0.5 text-caption font-medium ${TONES[tone]} ${className}`}>
      {children}
    </span>
  );
}
