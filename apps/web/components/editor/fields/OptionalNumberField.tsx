import React, { useId, useState } from 'react';

interface OptionalNumberFieldProps {
  label: string;
  /** Without a value, the field is empty and the chart decides. */
  value?: number;
  onChange: (value: number | undefined) => void;
}

const toNumber = (text: string) => (text.trim() === '' ? undefined : Number(text));

/** A field for a number that the user can leave empty. While the text is not a number, for example "-", the old value stays. */
export function OptionalNumberField({ label, value, onChange }: OptionalNumberFieldProps) {
  const id = useId();
  const [text, setText] = useState(value === undefined ? '' : String(value));
  // An undo can change the value from outside. The text follows, unless it already means the same number or is not finished.
  const typed = toNumber(text);
  const shown = Number.isNaN(typed) || typed === value ? text : String(value ?? '');

  const change = (next: string) => {
    setText(next);
    const number = toNumber(next);
    if (number === undefined || Number.isFinite(number)) onChange(number);
  };

  return (
    <div>
      <label htmlFor={id} className="text-[11px] text-gray-600 block mb-1">{label}</label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        placeholder="Automatic"
        value={shown}
        onChange={(event) => change(event.target.value)}
        onBlur={() => setText(String(value ?? ''))}
        className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:border-[#0D7377]"
      />
    </div>
  );
}
