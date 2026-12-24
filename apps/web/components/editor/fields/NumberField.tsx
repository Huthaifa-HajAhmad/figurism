import React, { useId, useState } from 'react';
import { INPUT_CLASS, LABEL_CLASS } from '@/components/ui/field';

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
}

/** A field for any number. While the text is not a number, for example "-" or empty, the old value stays. */
export function NumberField({ label, value, onChange }: NumberFieldProps) {
  const id = useId();
  const [text, setText] = useState(String(value));
  // An undo can change the value from outside. The text follows, unless it already means the same number.
  const shown = text.trim() !== '' && Number(text) !== value && !Number.isNaN(Number(text)) ? String(value) : text;

  const change = (next: string) => {
    setText(next);
    if (next.trim() !== '' && Number.isFinite(Number(next))) onChange(Number(next));
  };

  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASS}>{label}</label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        value={shown}
        onChange={(event) => change(event.target.value)}
        onBlur={() => setText(String(value))}
        className={INPUT_CLASS}
      />
    </div>
  );
}
