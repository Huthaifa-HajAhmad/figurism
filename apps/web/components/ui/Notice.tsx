import React from 'react';

const TONES = {
  warning: 'bg-warning-light border-warning-border text-warning',
  error: 'bg-error-light border-error-border text-error',
};

interface NoticeProps extends React.HTMLAttributes<HTMLDivElement> {
  tone: keyof typeof TONES;
}

/** A coloured box with a message. Give it the role "status" or "alert", so that screen readers say it. */
export function Notice({ tone, className = '', ...props }: NoticeProps) {
  return <div className={`rounded-md border p-3 text-sm ${TONES[tone]} ${className}`} {...props} />;
}
