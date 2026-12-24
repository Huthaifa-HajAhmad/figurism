'use client';

import React from 'react';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  badge?: string;
}

interface CustomSelectProps {
  id?: string;
  /** The name for screen readers, where no visible label is linked with the id. */
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  size?: 'sm' | 'md';
}

export function CustomSelect({
  id,
  label,
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  className = '',
  size = 'md',
}: CustomSelectProps) {
  const sizeClass = size === 'sm' ? 'h-8 text-xs' : 'h-9 text-sm';

  return (
    <div className={`relative inline-block w-full ${className}`}>
      <select
        id={id}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className={`w-full appearance-none truncate rounded-md border border-border-strong bg-surface-elevated pl-2.5 pr-8 ${sizeClass} text-text-primary transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer`}
      >
        {placeholder && (
          <option value="" disabled className="text-text-secondary">
            {placeholder}
          </option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="py-1">
            {opt.label} {opt.badge ? `(${opt.badge})` : ''}
          </option>
        ))}
      </select>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-text-secondary">
        <ChevronDown className="w-4 h-4" />
      </div>
    </div>
  );
}
