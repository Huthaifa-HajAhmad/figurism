import React from 'react';

interface CheckboxFieldProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  textClassName?: string;
}

export function CheckboxField({
  label,
  checked,
  onChange,
  textClassName = 'font-medium text-text-primary',
}: CheckboxFieldProps) {
  return (
    <label className={`flex items-center justify-between gap-3 text-xs ${textClassName} cursor-pointer`}>
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 cursor-pointer"
      />
    </label>
  );
}
