import React from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { parseText } from '@/lib/parser/csv-parser';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import { findProblems } from '@/test/accessibility';
import EditorClient from '../EditorClient';
// Loads the code of the chart before the first test. Otherwise the first test loads it while it waits for the chart,
// and on a busy computer the loading alone can use up the whole wait.
import '@/components/charts/renderers/VolcanoPlot';

vi.mock('@/lib/figures/storage', () => ({
  createFigureId: () => 'new', getFigureById: vi.fn(), getSavedFigures: async () => ({ figures: [], isComplete: true }), saveFigure: vi.fn(),
}));

beforeEach(async () => {
  useDataStore.getState().loadData(parseText('gene,log2FoldChange,padj\nTP53,2.5,0.0001\nMYC,,0.2\nGAPDH,0.1,0.9\nEGFR,-3,0.001'));
  useTemplateStore.setState({ selectedTemplateId: 'volcano-plot', columnMappings: {}, figureTitle: 'T' });
  render(<EditorClient />);
  fireEvent.keyDown(document.body, { key: 't' });
  // A search by text, because a search by role is slow on this large page and would hold up the chart it waits for.
  await screen.findByText(/^Left out/, { selector: 'button' });
});
afterEach(cleanup);

const table = () => screen.getByRole('region', { name: 'Table of this figure' });
const genes = () => [...table().querySelectorAll('tr[data-row] td:first-child')].map((cell) => cell.textContent);
const chosen = () => table().querySelector('[aria-current=true] td')?.textContent;

it('lists the rows that the figure leaves out, and says how many', async () => {
  expect(genes()).toEqual(['TP53', 'MYC', 'GAPDH', 'EGFR']);
  expect(within(table()).getByText(/1 row is not in the figure/)).toBeTruthy();
  expect(within(table()).getByText('missing')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Left out 1' }));
  expect(genes()).toEqual(['MYC']);
  fireEvent.click(screen.getByRole('button', { name: 'Coloured 2' }));
  expect(genes()).toEqual(['TP53', 'EGFR']);
  expect(await findProblems(document.body)).toEqual([]);
});

it('shows the row of a pressed mark', () => {
  fireEvent.click(document.querySelectorAll('svg[data-figure] circle')[1]);
  expect(chosen()).toBe('GAPDH');
  fireEvent.keyDown(screen.getByRole('group', { name: /^Rows/ }), { key: 'ArrowDown' });
  expect(chosen()).toBe('EGFR');
});

it('shows the row of a pressed mark also when the filter and the search hide it', () => {
  fireEvent.click(screen.getByRole('button', { name: 'Left out 1' }));
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'myc' } });
  expect(genes()).toEqual(['MYC']);
  fireEvent.click(document.querySelectorAll('svg[data-figure] circle')[0]);
  expect(chosen()).toBe('TP53');
  // The user can still hide it afterwards.
  fireEvent.click(screen.getByRole('button', { name: 'Left out 1' }));
  expect(genes()).toEqual(['MYC']);
});

it('shows the row again when the same mark is pressed after a search hid it', () => {
  const mark = document.querySelectorAll('svg[data-figure] circle')[0];
  fireEvent.click(mark);
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'myc' } });
  expect(chosen()).toBeUndefined();
  fireEvent.click(mark);
  expect(chosen()).toBe('TP53');
});

it('does not draw the chart again when only the page around it changes', async () => {
  const mark = document.querySelector('svg[data-figure] circle')!;
  fireEvent.mouseEnter(table().querySelector('tr[data-row="0"]')!);
  fireEvent.keyDown(document.body, { key: 's' });
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(mark.isConnected).toBe(true);
});

it('finds a row by its name with "Go to"', () => {
  fireEvent.keyDown(document.body, { key: '/' });
  const field = screen.getByRole('combobox', { name: /^Go to/ });
  fireEvent.change(field, { target: { value: 'egf' } });
  fireEvent.keyDown(field, { key: 'Enter' });
  expect(chosen()).toBe('EGFR');
});
