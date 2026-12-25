import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { parseText } from '@/lib/parser/csv-parser';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import { findProblems } from '@/test/accessibility';
import EditorClient from '../EditorClient';
// Loads the code of the chart before the first test. Otherwise the first test loads it while it waits for the chart,
// and on a busy computer the loading alone can use up the whole wait.
import '@/components/charts/renderers/BoxPlot';

vi.mock('@/lib/figures/storage', () => ({
  createFigureId: () => 'new', getFigureById: vi.fn(), getSavedFigures: async () => ({ figures: [], isComplete: true }), saveFigure: vi.fn(),
}));

beforeEach(async () => {
  localStorage.clear();
  const values = [3, 5, 4].flatMap((value, i) => [`Drug,${value * 10 + i}`, `Placebo,${value * 11 + i}`]);
  useDataStore.getState().loadData(parseText(['arm,tumor_volume_mm3', ...values].join('\n')));
  useTemplateStore.setState({ selectedTemplateId: 'box-plot', columnMappings: { x: 'arm', y: 'tumor_volume_mm3' }, figureTitle: 'T' });
  render(<EditorClient />);
  fireEvent.keyDown(document.body, { key: 'x' });
  // A search by text, because a search by role is slow on this large page and would hold up the chart it waits for.
  await screen.findByText('Suggestions', { selector: 'h3' });
});
afterEach(cleanup);

const names = () => within(screen.getByRole('region', { name: 'Suggestions' })).getAllByRole('heading', { level: 4 }).map((heading) => heading.textContent);
const groupsInFigure = () => [...document.querySelectorAll('svg[data-figure] text')].map((text) => text.textContent).filter((text) => text === 'Drug' || text === 'Placebo');
const undo = () => fireEvent.click(screen.getByRole('button', { name: /^Undo/ }));

it('changes the figure with one click, and one undo takes it back', async () => {
  expect(names()).toEqual(['Order of "arm"', 'Show the single values']);
  expect(await findProblems(document.body)).toEqual([]);
  expect(groupsInFigure()).toEqual(['Drug', 'Placebo']);

  fireEvent.click(screen.getByRole('button', { name: /^Use this order: / }));
  await waitFor(() => expect(groupsInFigure()).toEqual(['Placebo', 'Drug']));
  expect(names()).toEqual(['Show the single values']);

  undo();
  await waitFor(() => expect(groupsInFigure()).toEqual(['Drug', 'Placebo']));
  expect(names()).toEqual(['Order of "arm"', 'Show the single values']);
});

it('keeps a dismissed suggestion away and changes nothing else', () => {
  fireEvent.click(screen.getByRole('button', { name: 'No, thanks: Order of "arm"' }));
  expect(names()).toEqual(['Show the single values']);
  expect(groupsInFigure()).toEqual(['Drug', 'Placebo']);
});

it('writes a readable title with one click', async () => {
  fireEvent.click(await screen.findByRole('button', { name: 'Use “Tumor volume (mm³)”' }));
  await waitFor(() => expect(document.querySelector('svg[data-figure]')!.textContent).toContain('Tumor volume (mm³)'));
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Use “Tumor volume (mm³)”' })).toBeNull());
});
