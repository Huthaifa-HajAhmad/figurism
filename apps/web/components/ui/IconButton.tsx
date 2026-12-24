import React from 'react';

interface IconButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'title' | 'aria-label'> {
  /** The name for screen readers. */
  label: string;
  /** The text under the mouse, when it says more than the name. */
  tooltip?: string;
  /** Turns red under the mouse, for actions that remove something. */
  isDanger?: boolean;
}

/** A button that shows only an icon. */
export function IconButton({ label, tooltip = label, isDanger = false, className = '', ...props }: IconButtonProps) {
  const hover = isDanger ? 'hover:bg-error-light hover:text-error' : 'hover:bg-accent-light hover:text-text-primary';
  return (
    <button
      type="button"
      aria-label={label}
      title={tooltip}
      className={`grid h-7 w-7 flex-shrink-0 place-items-center rounded-sm text-text-secondary transition-colors disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent ${hover} ${className}`}
      {...props}
    />
  );
}
