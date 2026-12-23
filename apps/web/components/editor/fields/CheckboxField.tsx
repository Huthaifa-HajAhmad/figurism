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
  textClassName = 'font-medium text-gray-700',
}: CheckboxFieldProps) {
  return (
    <label className={`flex items-center justify-between text-xs ${textClassName} cursor-pointer`}>
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="rounded border-gray-300 text-[#0D7377] focus:ring-[#0D7377] w-4 h-4 cursor-pointer"
      />
    </label>
  );
}
