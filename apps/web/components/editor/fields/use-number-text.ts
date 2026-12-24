import { useState } from 'react';

const toNumber = (text: string) => (text.trim() === '' ? undefined : Number(text));

/**
 * The text of a number field. The user can type unfinished numbers such as "-" or "2.", which do not change the value.
 * When the value changes from outside, for example by an undo, the text follows.
 */
export function useNumberText(value: number | undefined, onChange: (value: number | undefined) => void) {
  const [text, setText] = useState(String(value ?? ''));
  const [known, setKnown] = useState(value);
  if (value !== known) {
    setKnown(value);
    if (toNumber(text) !== value) setText(String(value ?? ''));
  }
  const change = (next: string) => {
    setText(next);
    const number = toNumber(next);
    if (number === undefined || Number.isFinite(number)) onChange(number);
  };
  return { value: text, onChange: (event: { target: { value: string } }) => change(event.target.value), onBlur: () => setText(String(value ?? '')) };
}
