import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import type { EditorStyles } from '@/lib/figures/types';
import { namedRoles } from '@/lib/charts/groups';
import { GroupList } from '../GroupList';

const data = [['low', 'A', 1], ['high', 'B', 2], ['high', 'C', null]].map(([dose, arm, v]) => ({ dose, arm, v }));

it('knows the names that a chart shows, and which of them have colours', () => {
  expect(namedRoles('bar-chart', data, { x: 'dose', y: 'v', group: 'arm' })).toEqual([
    { slot: 'x', column: 'dose', names: ['low', 'high'], hasColors: false },
    { slot: 'group', column: 'arm', names: ['A', 'B'], hasColors: true },
  ]);
  expect(namedRoles('bar-chart', data, { x: 'dose', y: 'v' })).toMatchObject([{ slot: 'x', hasColors: true }]);
  expect(namedRoles('line-chart', data, { x: 'v', y: 'v', color: 'arm' })).toMatchObject([{ slot: 'color', names: ['A', 'B'] }]);
  expect(namedRoles('volcano-plot', data, { x: 'v', y: 'v' })).toEqual([]);
});

it('moves and colours a group, and goes back to the table and the palette', () => {
  let styles: EditorStyles = {};
  function List() {
    const [current, setCurrent] = useState<EditorStyles>({});
    styles = current;
    const role = { slot: 'x', column: 'dose', names: ['low', 'mid', 'high'], hasColors: true };
    return <GroupList role={role} styles={current} updateStyles={(changes) => setCurrent({ ...current, ...changes })} />;
  }
  render(<List />);
  const shown = () => screen.getAllByRole('listitem').map((item) => item.textContent);
  fireEvent.click(screen.getByRole('button', { name: 'Move high up' }));
  expect(shown()).toEqual(['low', 'high', 'mid']);
  expect((screen.getByRole('button', { name: 'Move mid down' }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(screen.getByLabelText('Color of high'), { target: { value: '#123456' } });
  expect(styles.ownColors).toEqual({ high: '#123456' });
  fireEvent.click(screen.getByText('Order of the table'));
  fireEvent.click(screen.getByText('Colors of the palette'));
  expect(shown()).toEqual(['low', 'mid', 'high']);
  expect(styles.ownColors).toBeUndefined();
  // The user chose this order, so the app does not suggest another one.
  expect(styles.dismissedSuggestions).toEqual(['order-x:dose']);
});
