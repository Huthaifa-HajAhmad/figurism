import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MarksTab } from '../MarksTab';

afterEach(cleanup);

it('lets the user say whether a forest plot shows ratios or differences', () => {
  const updateStyles = vi.fn();
  const { rerender } = render(<MarksTab chartType="forest-plot" styles={{}} updateStyles={updateStyles} />);
  const field = screen.getByLabelText('Kind of Effect');
  fireEvent.change(field, { target: { value: 'difference' } });
  expect(updateStyles).toHaveBeenLastCalledWith({ effectKind: 'difference' });

  rerender(<MarksTab chartType="forest-plot" styles={{ effectKind: 'difference' }} updateStyles={updateStyles} />);
  fireEvent.change(field, { target: { value: '' } });
  expect(updateStyles).toHaveBeenLastCalledWith({ effectKind: undefined });

  rerender(<MarksTab chartType="bar-chart" styles={{}} updateStyles={updateStyles} />);
  expect(screen.queryByLabelText('Kind of Effect')).toBeNull();
});
