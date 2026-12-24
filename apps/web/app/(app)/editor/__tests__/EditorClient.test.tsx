import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SavedFigure } from '@/lib/figures/types';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import EditorClient from '../EditorClient';

const storage = vi.hoisted(() => ({ createFigureId: () => 'new', getFigureById: vi.fn(), getSavedFigures: vi.fn(), saveFigure: vi.fn() }));
vi.mock('@/lib/figures/storage', () => storage);
const files = vi.hoisted(() => ({ saveFigureFile: vi.fn() }));
vi.mock('@/lib/export/save-figure', () => files);

const saved: SavedFigure = {
  id: 'fig_1', title: 'My figure', templateId: 'volcano-plot', journalPreset: 'ajhg_2col', createdAt: '', updatedAt: '',
  dataSnapshot: {
    headers: ['gene', 'fc', 'effect', 'padj'],
    rows: [['TP53', 3, 1.5, 1e-9], ['MDM2', -3, 2.5, 1e-7], ['GAPDH', 0, 0.1, 0.9]],
  },
  editorState: { columnMappings: { x: 'effect' }, styles: {}, annotations: [], zoom: 100 },
};

const chartTexts = () => [...document.querySelectorAll('svg[data-figure] text')].map((node) => node.textContent);
const chartIsDrawn = () => waitFor(() => expect(chartTexts().length).toBeGreaterThan(0), { timeout: 5000 });

beforeEach(() => {
  vi.clearAllMocks();
  storage.getSavedFigures.mockResolvedValue({ figures: [], isComplete: true });
  useDataStore.setState({ parsedData: null });
  useTemplateStore.setState({ selectedTemplateId: null, columnMappings: {}, figureTitle: 'Untitled Figure' });
});

describe('EditorClient', () => {
  it('exports the chart and not an icon of the page', async () => {
    useTemplateStore.setState({ selectedTemplateId: 'bar-chart' });
    render(<EditorClient />);
    await chartIsDrawn();
    fireEvent.click(screen.getByRole('button', { name: 'Export' }));
    fireEvent.click(screen.getByRole('button', { name: /^SVG/ }));
    await waitFor(() => expect(files.saveFigureFile).toHaveBeenCalled());
    expect(files.saveFigureFile.mock.calls[0][0].querySelectorAll('.bar').length).toBeGreaterThan(0);
  });

  it('saves example rows under the right headers, also when the first person has fewer fields', async () => {
    storage.saveFigure.mockImplementation(async (figure) => figure);
    render(<EditorClient />);
    fireEvent.click(screen.getByText('Save Figure'));
    await waitFor(() => expect(storage.saveFigure).toHaveBeenCalled());
    const { headers, rows } = storage.saveFigure.mock.calls[0][0].dataSnapshot;
    const proband = rows.find((row: unknown[]) => row[headers.indexOf('individualId')] === 'II-1');
    expect(proband[headers.indexOf('sex')]).toBe('female');
    expect(proband[headers.indexOf('paternalId')]).toBe('I-1');
  });

  it('opens a saved figure with its mappings and fills the missing ones', async () => {
    storage.getFigureById.mockResolvedValue(saved);
    render(<EditorClient figureId="fig_1" />);
    await waitFor(() => expect(chartTexts()).toContain('-log10(padj)'), { timeout: 5000 });
    expect(chartTexts()).toContain('TP53');
    expect(useDataStore.getState().parsedData!.columns.map((column) => column.inferredType)).toContain('numerical');
  });

  it('says so when a figure does not exist, and does not show example data in its place', async () => {
    storage.getFigureById.mockResolvedValue(null);
    render(<EditorClient figureId="fig_gone" />);
    expect(await screen.findByText(/could not be found/i)).toBeTruthy();
    expect(document.querySelector('svg[data-figure]')).toBeNull();
    // Saving here would store example data under the id of the missing figure.
    expect((screen.getByText('Save Figure').closest('button') as HTMLButtonElement).disabled).toBe(true);
  });

  it('draws a family tree with its saved positions', async () => {
    const people = ['Ada', 'Bea'].map((label, index) => ({
      id: label, type: 'female' as const, label, age: '', x: 700 * index, y: 100, affected: false, carrier: false, deceased: false, proband: false,
    }));
    storage.getFigureById.mockResolvedValue({
      ...saved,
      templateId: 'pedigree-tree',
      dataSnapshot: { headers: ['individualId'], rows: [['Ada'], ['Bea']], canvasData: { nodes: people, edges: [], annotations: [] } },
      editorState: { ...saved.editorState, columnMappings: {} },
    });
    render(<EditorClient figureId="fig_1" />);
    await waitFor(() => expect(chartTexts()).toContain('Bea'), { timeout: 5000 });
    expect(document.querySelector('[aria-label="female: Bea"]')!.getAttribute('transform')).toBe('translate(700, 100)');
  });

  it('offers every chart type', () => {
    render(<EditorClient />);
    const options = [...document.querySelectorAll('option')].map((option) => option.getAttribute('value'));
    expect(options).toEqual(expect.arrayContaining(['radar-comparison', 'composition-breakdown', 'pedigree-tree']));
  });

  it('does not suggest a significance result that nobody calculated', () => {
    useTemplateStore.setState({ selectedTemplateId: 'bar-chart' });
    render(<EditorClient />);
    fireEvent.click(screen.getByText('Annotations'));
    expect((screen.getByText('+ Add P-Value Bracket').closest('button') as HTMLButtonElement).disabled).toBe(true);
  });
});
