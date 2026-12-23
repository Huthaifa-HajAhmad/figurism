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
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  className = '',
  size = 'md',
}: CustomSelectProps) {
  const pyClass = size === 'sm' ? 'py-1.5' : 'py-2';
  const textClass = size === 'sm' ? 'text-xs' : 'text-sm';

  return (
    <div className={`relative inline-block w-full ${className}`}>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className={`w-full appearance-none bg-white border border-gray-200 hover:border-gray-300 rounded-lg pl-3 pr-9 ${pyClass} ${textClass} text-gray-800 font-sans shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#0D7377]/20 focus:border-[#0D7377] disabled:opacity-50 disabled:bg-gray-50 disabled:cursor-not-allowed cursor-pointer`}
      >
        {placeholder && (
          <option value="" disabled className="text-gray-400">
            {placeholder}
          </option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="py-1">
            {opt.label} {opt.badge ? `(${opt.badge})` : ''}
          </option>
        ))}
      </select>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400">
        <ChevronDown className="w-4 h-4 text-gray-500 transition-transform" />
      </div>
    </div>
  );
}
