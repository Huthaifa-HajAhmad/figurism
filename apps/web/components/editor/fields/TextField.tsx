import React, { useId } from 'react';
import { INPUT_CLASS, LABEL_CLASS } from '@/components/ui/field';

interface TextFieldProps {
  label: string;
  name?: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}

export function TextField({ label, name, value, placeholder, onChange }: TextFieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASS}>{label}</label>
      <input
        id={id}
        name={name}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={INPUT_CLASS}
      />
    </div>
  );
}
