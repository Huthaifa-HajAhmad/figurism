import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MarksTab } from '../MarksTab';

afterEach(cleanup);

it('lets the user say whether a volcano plot gets ratios or log2 values', () => {
  const updateStyles = vi.fn();
  const { rerender } = render(<MarksTab chartType="volcano-plot" styles={{}} updateStyles={updateStyles} />);
  const field = screen.getByLabelText('Fold Change Values');
  fireEvent.change(field, { target: { value: 'ratio' } });
  expect(updateStyles).toHaveBeenLastCalledWith({ foldChangeKind: 'ratio' });

  rerender(<MarksTab chartType="volcano-plot" styles={{ foldChangeKind: 'ratio' }} updateStyles={updateStyles} />);
  fireEvent.change(field, { target: { value: '' } });
  expect(updateStyles).toHaveBeenLastCalledWith({ foldChangeKind: undefined });

  rerender(<MarksTab chartType="bar-chart" styles={{}} updateStyles={updateStyles} />);
  expect(screen.queryByLabelText('Fold Change Values')).toBeNull();
});
