import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { EditorStyles } from '@/lib/figures/types';
import { MarksTab } from '../MarksTab';

afterEach(cleanup);

function show(styles: EditorStyles) {
  const updateStyles = vi.fn();
  render(<MarksTab chartType="heatmap" styles={styles} updateStyles={updateStyles} />);
  return updateStyles;
}

it('offers the method only when something is grouped', () => {
  const updateStyles = show({});
  expect(screen.queryByLabelText('Distance')).toBeNull();
  fireEvent.click(screen.getByLabelText('Group similar rows'));
  expect(updateStyles).toHaveBeenCalledWith({ clusterRows: true });
  cleanup();
  const update = show({ clusterRows: true });
  fireEvent.change(screen.getByLabelText('Distance'), { target: { value: 'correlation' } });
  expect(update).toHaveBeenCalledWith({ clusterDistance: 'correlation' });
});

it('lets the user choose the middle of the colours', () => {
  const updateStyles = show({});
  fireEvent.click(screen.getByLabelText('Colors with a middle point'));
  expect(updateStyles).toHaveBeenCalledWith({ colorMidpoint: 0 });
  cleanup();
  const update = show({ colorMidpoint: 0 });
  const middle = screen.getByLabelText('Middle value');
  fireEvent.change(middle, { target: { value: '1.5' } });
  expect(update).toHaveBeenLastCalledWith({ colorMidpoint: 1.5 });
  update.mockClear();
  // An empty field is not zero.
  fireEvent.change(middle, { target: { value: '' } });
  expect(update).not.toHaveBeenCalled();
});
