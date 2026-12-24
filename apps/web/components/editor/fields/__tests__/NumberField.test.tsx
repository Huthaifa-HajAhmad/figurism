import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { NumberField } from '../NumberField';

it('keeps unfinished text without changing the value, and follows an undo', () => {
  const onChange = vi.fn();
  const { rerender } = render(<NumberField label="Limit" value={5} onChange={onChange} />);
  const field = screen.getByLabelText('Limit') as HTMLInputElement;
  for (const text of ['', '-']) {
    fireEvent.change(field, { target: { value: text } });
    expect(field.value).toBe(text);
  }
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.change(field, { target: { value: '-2' } });
  expect(onChange).toHaveBeenLastCalledWith(-2);
  rerender(<NumberField label="Limit" value={-2} onChange={onChange} />);
  rerender(<NumberField label="Limit" value={5} onChange={onChange} />);
  expect(field.value).toBe('5');
});
