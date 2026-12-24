import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { EditableTitle } from '../EditableTitle';

afterEach(cleanup);

function edit(title: string, typed?: string) {
  const onChange = vi.fn();
  render(<EditableTitle title={title} onChange={onChange} />);
  fireEvent.click(screen.getByTitle('Click to rename figure'));
  const field = screen.getByLabelText('Figure title');
  if (typed !== undefined) fireEvent.change(field, { target: { value: typed } });
  fireEvent.blur(field);
  return onChange;
}

it('does not write the placeholder "New Figure" into the figure when the user types nothing', () => {
  expect(edit('New Figure')).not.toHaveBeenCalled();
});

it('saves a new title', () => {
  expect(edit('New Figure', 'Response')).toHaveBeenCalledWith('Response');
});
