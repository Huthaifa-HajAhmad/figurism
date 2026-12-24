import React, { useId } from 'react';
import { INPUT_CLASS, LABEL_CLASS } from '@/components/ui/field';
import { useNumberText } from './use-number-text';

interface OptionalNumberFieldProps {
  label: string;
  /** Without a value, the field is empty and the chart decides. */
  value?: number;
  onChange: (value: number | undefined) => void;
}

/** A field for a number that the user can leave empty. While the text is not a number, for example "-", the old value stays. */
export function OptionalNumberField({ label, value, onChange }: OptionalNumberFieldProps) {
  const id = useId();
  const field = useNumberText(value, onChange);

  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASS}>{label}</label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        placeholder="Automatic"
        {...field}
        className={INPUT_CLASS}
      />
    </div>
  );
}
