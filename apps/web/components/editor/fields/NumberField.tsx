import React, { useId } from 'react';
import { INPUT_CLASS, LABEL_CLASS } from '@/components/ui/field';
import { useNumberText } from './use-number-text';

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
}

/** A field for any number. While the text is not a number, for example "-" or empty, the old value stays. */
export function NumberField({ label, value, onChange }: NumberFieldProps) {
  const id = useId();
  const field = useNumberText(value, (number) => number !== undefined && onChange(number));

  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASS}>{label}</label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        {...field}
        className={INPUT_CLASS}
      />
    </div>
  );
}
