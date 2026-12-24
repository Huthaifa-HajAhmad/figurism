import React from 'react';

interface ChoiceGroupProps<Value extends string | number> {
  /** What the user chooses, for screen readers. */
  label: string;
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
  /** Grid columns, for more options than fit in one row. */
  className?: string;
}

/** A few choices next to each other. One of them is on. */
export function ChoiceGroup<Value extends string | number>({ label, options, value, onChange, className = 'grid-flow-col' }: ChoiceGroupProps<Value>) {
  return (
    <div role="group" aria-label={label} className={`grid gap-0.5 rounded-md bg-surface p-0.5 ${className}`}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`h-7 rounded-sm border px-2 text-xs font-semibold transition-colors ${
            option.value === value ? 'border-border-strong bg-surface-elevated text-text-primary shadow-sm' : 'border-transparent text-text-secondary hover:text-text-primary'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
