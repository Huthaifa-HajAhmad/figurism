import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { removeAccountCopies } from '@/lib/figures/account-work';
import { parseText } from '@/lib/parser/csv-parser';
import { readRemembered } from '@/lib/templates/remembered-columns';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import EditorClient from '../EditorClient';

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const BOX = { id: 'box-plot', name: 'Box Plot' };
/** Opens a new figure from a table, as the gallery does. */
async function openTable(header: string, mappings?: Record<string, string>, fileName = 'mice.csv') {
  const rows = [1, 2, 3, 4, 5, 6].map((n) => `${n % 2 ? 'A' : 'B'},${n * 1.5},${n * 2.5}`);
  useDataStore.getState().loadData({ ...parseText([header, ...rows].join('\n')), fileName });
  useTemplateStore.getState().selectTemplate(BOX, mappings);
  render(<EditorClient />);
  await waitFor(() => expect(document.querySelector('svg[data-figure] .box')).toBeTruthy(), { timeout: 10000 });
}
const axisTitles = () => [...document.querySelectorAll('svg[data-figure] .axis-title')].map((title) => title.textContent);
const save = async () => {
  fireEvent.click(screen.getByRole('button', { name: /^Save/ }));
  await waitFor(() => expect(localStorage.getItem('figurism_saved_figures_v1')).toBeTruthy());
};

/** Chooses the column of the values by hand. */
async function chooseY(column: string) {
  fireEvent.change(screen.getByLabelText(/^Value/, { selector: 'select' }), { target: { value: column } });
  await waitFor(() => expect(axisTitles()[1]).toBe(column));
}
const TV = [{ chart: 'box-plot', role: 'y', column: 'tv d21' }];
const forgetTv = () => fireEvent.click(screen.getByRole('button', { name: /^Forget "TV_d21"/ }));

it('uses a corrected column again in the next table, says so, and forgets it when the user wants', async () => {
  await openTable('arm,BW_d0,TV_d21');
  await chooseY('TV_d21');
  expect(screen.queryByText(/this browser remembers it/)).toBeNull();
  await save();
  await waitFor(() => expect(readRemembered()).toEqual(TV));
  await screen.findByText(/this browser remembers it/);
  cleanup();

  await openTable('cage,BW_d0,TV_d21');
  expect(axisTitles()).toEqual(['cage', 'TV_d21']);
  forgetTv();
  expect(readRemembered()).toEqual([]);
  expect(screen.queryByText(/this browser remembers it/)).toBeNull();
  // The open figure stays as it is.
  expect(axisTitles()).toEqual(['cage', 'TV_d21']);
});

it('does not learn a name again that the user made it forget', async () => {
  await openTable('arm,BW_d0,TV_d21');
  await chooseY('TV_d21');
  await save();
  await waitFor(() => expect(readRemembered()).toEqual(TV));
  forgetTv();
  localStorage.removeItem('figurism_saved_figures_v1');
  await save();
  await screen.findByText('Saved in this browser');
  expect(readRemembered()).toEqual([]);
});

it('learns nothing from a choice that was never saved, or that came from a suggestion', async () => {
  await openTable('arm,BW_d0,TV_d21');
  await chooseY('TV_d21');
  expect(readRemembered()).toEqual([]);
  cleanup();

  await openTable('arm,BW_d0,TV_d21', { x: 'arm', y: 'TV_d21' });
  await save();
  expect(readRemembered()).toEqual([]);
});

it('learns nothing from a sample dataset', async () => {
  await openTable('arm,BW_d0,TV_d21', undefined, 'patient-demographics.csv');
  await chooseY('TV_d21');
  await save();
  expect(readRemembered()).toEqual([]);
});

it('is forgotten when the user signs out', () => {
  localStorage.setItem('figurism_column_names_v1', JSON.stringify({ names: TV }));
  expect(readRemembered()).toEqual(TV);
  removeAccountCopies('user-1');
  expect(readRemembered()).toEqual([]);
});
