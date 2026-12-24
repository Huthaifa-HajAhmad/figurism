import React from 'react';
import { CustomSelect, type SelectOption } from '@/components/ui/CustomSelect';
import { LABEL_CLASS } from '@/components/ui/field';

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
      <label htmlFor={id} className={LABEL_CLASS}>{label}</label>
      <CustomSelect id={id} size="sm" value={value} options={options} onChange={(chosen) => onChange(chosen || undefined)} />
      <p className="text-caption text-text-secondary mt-1">{hint}</p>
    </div>
  );
}
