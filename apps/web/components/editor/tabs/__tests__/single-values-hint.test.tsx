import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { smallestGroupSize } from '@/lib/charts/groups';
import { MarksTab } from '../MarksTab';

const rows = (sizes: Record<string, number>) => Object.entries(sizes).flatMap(([g, n]) => Array.from({ length: n }, (_, v) => ({ g, v })));

it('knows the number of values in the smallest group', () => {
  expect(smallestGroupSize('box-plot', rows({ a: 12, b: 4 }), { x: 'g', y: 'v' })).toBe(4);
  expect(smallestGroupSize('violin-plot', [...rows({ a: 3 }), { g: 'a', v: null }], { group: 'g', value: 'v' })).toBe(3);
  expect(smallestGroupSize('bar-chart', rows({ a: 12, b: 11 }), { x: 'g', y: 'v' })).toBe(11);
  // Bars with one value each show no summary, so there is nothing to suggest.
  expect(smallestGroupSize('bar-chart', rows({ a: 1, b: 1 }), { x: 'g', y: 'v' })).toBeNull();
  expect(smallestGroupSize('scatter-plot', rows({ a: 2 }), { x: 'g', y: 'v' })).toBeNull();
});

it('suggests single values for small groups until they are shown', () => {
  const updateStyles = vi.fn();
  const tab = (smallestGroup: number, styles = {}) => <MarksTab chartType="box-plot" styles={styles} updateStyles={updateStyles} smallestGroup={smallestGroup} />;
  const { rerender } = render(tab(9));
  expect(screen.getByRole('status').textContent).toMatch(/fewer than 10 values/);
  fireEvent.click(screen.getByLabelText('Show every value as a point'));
  expect(updateStyles).toHaveBeenCalledWith({ showPoints: true });
  rerender(tab(9, { showPoints: true }));
  expect(screen.queryByRole('status')).toBeNull();
  rerender(tab(10));
  expect(screen.queryByRole('status')).toBeNull();
});
