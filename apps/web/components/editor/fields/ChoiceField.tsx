import React from 'react';
import { CustomSelect, type SelectOption } from '@/components/ui/CustomSelect';

interface ChoiceFieldProps {
  id: string;
  label: string;
  /** An empty value means that the user made no choice. */
  value?: string;
  options: SelectOption[];
  /** Explains below the field what the choice changes. */
  hint: string;
  onChange: (value?: string) => void;
}

/** A setting with a few choices and an explanation. */
export function ChoiceField({ id, label, value = '', options, hint, onChange }: ChoiceFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="text-xs font-medium text-gray-600 block mb-1">{label}</label>
      <CustomSelect id={id} size="sm" value={value} options={options} onChange={(chosen) => onChange(chosen || undefined)} />
      <p className="text-[11px] text-gray-600 mt-1">{hint}</p>
    </div>
  );
}
