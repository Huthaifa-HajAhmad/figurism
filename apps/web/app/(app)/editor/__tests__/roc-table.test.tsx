import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { inferColumnTypes } from '@/lib/parser/column-inference';
import { recordsToRows } from '@/lib/parser/records';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import EditorClient from '../EditorClient';

vi.mock('@/lib/figures/storage', () => ({
  createFigureId: () => 'new', getFigureById: vi.fn(), getSavedFigures: async () => ({ figures: [], isComplete: true }), saveFigure: vi.fn(),
}));

const openTab = (name: string) => fireEvent.click(screen.getByText(name));
const column = (label: RegExp) => screen.getByLabelText(label) as HTMLSelectElement;
const direction = () => screen.queryByLabelText('Lower scores mean the event') as HTMLInputElement | null;

it('a ROC curve uses one kind of table, and a new score starts with the usual direction', async () => {
  const table = [
    { score: 1, marker_b: 4, diagnosis: 'case', fpr: 0.1, tpr: 0.6 }, { score: 2, marker_b: 6, diagnosis: 'case', fpr: 0.2, tpr: 0.8 },
    { score: 4, marker_b: 5, diagnosis: 'control', fpr: 0.5, tpr: 0.9 }, { score: 1.5, marker_b: 2, diagnosis: 'control', fpr: 1, tpr: 1 },
  ];
  const { headers, rows } = recordsToRows(table);
  useDataStore.setState({ parsedData: { headers, rows, columns: inferColumnTypes(headers, rows) } as never });
  useTemplateStore.setState({ selectedTemplateId: 'roc-curve', columnMappings: {}, figureTitle: 'T' });
  render(<EditorClient />);
  expect([column(/^False Positive/).value, column(/^Score/).value]).toEqual(['fpr', '']);
  openTab('Marks');
  expect(direction()).toBeNull();

  openTab('Data');
  fireEvent.change(column(/^Score/), { target: { value: 'score' } });
  fireEvent.change(column(/^True Result/), { target: { value: 'diagnosis' } });
  expect([column(/^False Positive/).value, column(/^True Positive/).value]).toEqual(['', '']);
  await waitFor(() => expect(document.body.textContent).toContain('AUC = 0.25'));

  openTab('Marks');
  fireEvent.click(direction()!);
  await waitFor(() => expect(document.body.textContent).toContain('AUC = 0.75'));

  openTab('Data');
  fireEvent.change(column(/^Score/), { target: { value: 'marker_b' } });
  openTab('Marks');
  expect(direction()!.checked).toBe(false);
});
