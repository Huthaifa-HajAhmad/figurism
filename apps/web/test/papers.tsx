import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { PaperPage } from '@/components/papers/PaperPage';
import type { SavedFigure } from '@/lib/figures/types';
import { createPanel, createPaper, createPaperFigure, type Paper, type PaperFigure } from '@/lib/papers/paper';

export const savedChart = (id: string, changes: Partial<SavedFigure> = {}): SavedFigure => ({
  id, title: `Chart ${id}`, templateId: 'scatter-plot', journalPreset: 'nature_genetics', createdAt: '2026-01-01', updatedAt: '2026-01-01',
  dataSnapshot: { headers: ['dose', 'effect'], rows: [[1, 2], [3, 4]], isPersonalDataReviewed: true },
  editorState: { columnMappings: { x: 'dose', y: 'effect' }, styles: {}, annotations: [], zoom: 100 },
  ...changes,
});

/** A paper with one figure. Without other panels, it has the two examples "volcano plot" and "box plot". */
export function paperWith(changes: Partial<PaperFigure> = {}): Paper {
  const panels = ['volcano-plot', 'box-plot'].map((exampleId, slotIndex) => createPanel(slotIndex, { exampleId }));
  return { ...createPaper('My paper', 'nature_genetics'), figures: [createPaperFigure({ panels, ...changes })] };
}

/** Puts papers and charts into the browser storage, like a guest who saved them. */
export function storeInBrowser(papers: Paper[], charts: SavedFigure[] = []) {
  localStorage.setItem('figurism_papers_v1', JSON.stringify(papers));
  localStorage.setItem('figurism_saved_figures_v1', JSON.stringify(charts));
}

export const storedPapers = (): Paper[] => JSON.parse(localStorage.getItem('figurism_papers_v1')!);

/** Opens the page of the first figure and waits until it is there. */
export async function openPaper(paper: Paper, charts: SavedFigure[] = []) {
  storeInBrowser([paper], charts);
  const view = render(<PaperPage paperId={paper.id} figureId={paper.figures[0].id} />);
  await screen.findByRole('article', { name: 'Page of the journal' });
  // The page can be visible a moment before React runs its effects, and they are what listens to the keyboard.
  await act(async () => {});
  return view;
}
