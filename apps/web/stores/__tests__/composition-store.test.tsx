import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import ComposerPage from '@/app/(app)/composer/page';
import EditorClient from '@/app/(app)/editor/EditorClient';
import { assignPanel, createInitialComposition, createPanelFromFigure, setCaptionNote } from '@/components/composer/composition';
import type { SavedFigure } from '@/lib/figures/types';
import { useCompositionStore } from '../composition-store';

const saved = (title: string): SavedFigure => ({
  id: 'f1', title, templateId: 'scatter-plot', journalPreset: 'nature_genetics', createdAt: '', updatedAt: '',
  dataSnapshot: { headers: ['dose', 'effect'], rows: [[1, 2], [3, 4]] },
  editorState: { columnMappings: { x: 'dose', y: 'effect' }, styles: {}, annotations: [], zoom: 100 },
});
const server = vi.hoisted(() => ({ figure: null as unknown }));
vi.mock('@/lib/figures/storage', () => ({
  getFigureById: async () => server.figure, getSavedFigures: async () => ({ figures: [], isComplete: true }), saveFigure: vi.fn(),
}));

beforeEach(() => {
  const composition = createInitialComposition();
  const panels = assignPanel(composition.panels, createPanelFromFigure(saved('Old title'), 0));
  useCompositionStore.setState({ composition: { ...composition, title: 'My figure', panels: setCaptionNote(panels, panels.at(-1)!.id, 'A note.') } });
  server.figure = saved('New title');
});
afterEach(cleanup);

it('the page keeps the composition while the user is in the editor, and then shows the changed figure with its note', async () => {
  render(<ComposerPage />);
  await waitFor(() => expect(useCompositionStore.getState().composition.panels.map(({ title }) => title)).toContain('New title'));
  expect(screen.getByTitle('Edit the caption').textContent).toMatch(/^My figure\..*\(A\) A note\./);
  expect(screen.getByRole('button', { name: 'Edit panel (A)' })).toBeTruthy();
});

it('a panel stays when its figure was deleted', async () => {
  server.figure = undefined;
  render(<ComposerPage />);
  await screen.findByRole('button', { name: 'Edit panel (A)' });
  expect(useCompositionStore.getState().composition.panels.map(({ title }) => title)).toContain('Old title');
});

it('the editor leads back to the page that the figure belongs to', async () => {
  render(<EditorClient figureId="f1" />);
  expect(await screen.findByRole('link', { name: 'My figure' })).toHaveProperty('pathname', '/composer');
});

it('panels that are dropped on each other change places', () => {
  render(<ComposerPage />);
  const data = { getData: () => '1', setData: () => {} };
  fireEvent.drop(screen.getByRole('button', { name: 'Edit panel (A)' }), { dataTransfer: data });
  expect(screen.getByRole('button', { name: 'Edit panel (B)' })).toBeTruthy();
  // The list of panels stays in reading order.
  const list = screen.getByRole('navigation', { name: 'Panels of this figure' }).textContent!;
  expect(list.indexOf('(A)')).toBeLessThan(list.indexOf('(B)'));
});
