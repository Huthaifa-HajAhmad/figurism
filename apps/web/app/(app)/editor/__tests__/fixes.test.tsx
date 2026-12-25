import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { parseText } from '@/lib/parser/csv-parser';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import { findProblems } from '@/test/accessibility';
import EditorClient from '../EditorClient';
// Loads the code of the chart before the first test. Otherwise the first test loads it while it waits for the chart,
// and on a busy computer the loading alone can use up the whole wait.
import '@/components/charts/renderers/ScatterPlot';

vi.mock('@/lib/figures/storage', () => ({
  createFigureId: () => 'new', getFigureById: vi.fn(), getSavedFigures: async () => ({ figures: [], isComplete: true }), saveFigure: vi.fn(),
}));

beforeEach(async () => {
  useDataStore.getState().loadData(parseText('tumor_size,age_years,group\n2.5,40,A\n,50,A\n1.1,60,B'));
  useTemplateStore.setState({ selectedTemplateId: 'scatter-plot', columnMappings: { x: 'age_years', y: 'tumor_size' }, figureTitle: 'T' });
  render(<EditorClient />);
  fireEvent.keyDown(document.body, { key: 'x' });
  // A search by text, because a search by role is slow on this large page and would hold up the chart it waits for.
  await screen.findByText('2 things to fix', { selector: 'h2' });
});
afterEach(cleanup);

const panel = () => screen.getByRole('complementary', { name: 'Fixes and settings' });
const pins = () => screen.queryAllByRole('button', { name: /^\d to fix/ });

it('lists what to fix with a number, and the same number stands in the figure', async () => {
  const items = within(panel()).getAllByRole('listitem').filter((item) => item.hasAttribute('data-fix'));
  expect(items.map((item) => item.querySelector('b')!.textContent)).toEqual(['1', '2']);
  expect(pins().map((pin) => pin.textContent)).toEqual(['1', '2']);
  expect(document.querySelector('svg[data-figure]')!.contains(pins()[0])).toBe(false);
  expect(within(screen.getByRole('group', { name: 'Tools' })).getByRole('button', { name: /^Fixes 2/ })).toBeTruthy();
  fireEvent.click(pins()[1]);
  expect(document.activeElement).toBe(items[1]);
  expect(await findProblems(document.body)).toEqual([]);
});

it('opens the field for the title of the axis, and the point is gone after the user wrote a name', async () => {
  fireEvent.click(within(panel()).getAllByRole('button', { name: 'Write a name' })[0]);
  await waitFor(() => expect((document.activeElement as HTMLInputElement).name).toMatch(/AxisTitle/));
  fireEvent.change(document.activeElement!, { target: { value: 'Age (years)' } });
  expect(await screen.findByRole('heading', { name: '1 thing to fix' })).toBeTruthy();
});

it('opens the table at the rows that the figure leaves out', async () => {
  fireEvent.click(within(panel()).getByRole('button', { name: 'Show the rows' }));
  const table = await screen.findByRole('region', { name: 'Table of this figure' });
  await waitFor(() => expect(table.querySelectorAll('tr[data-row]')).toHaveLength(1));
  expect(table.querySelector('tr[data-row]')!.textContent).toContain('50');
});

it('says before the export how many things are open, and does not stop the export', () => {
  fireEvent.click(screen.getByRole('button', { name: 'Export' }));
  const dialog = screen.getByRole('dialog', { name: 'Export' });
  expect(dialog.textContent).toContain('2 things to fix. You can still export.');
  expect(within(dialog).getByRole('button', { name: /^PDF/ })).toBeTruthy();
});

it('removes the numbers when the figure stands alone, until the list opens again', () => {
  fireEvent.keyDown(document.body, { key: 'f' });
  expect(pins()).toEqual([]);
  // The list explains the numbers, so they come together.
  fireEvent.keyDown(document.body, { key: 'x' });
  expect(pins()).toHaveLength(2);
});

it('forgets the old points at once when another table is loaded', () => {
  act(() => useDataStore.getState().loadData(parseText('tumor_size,age_years,group\n1,2,A\n3,4,B')));
  expect(pins()).toEqual([]);
  expect(within(panel()).getByText('The figure is being checked.')).toBeTruthy();
});
