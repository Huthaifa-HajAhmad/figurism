import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import EditorClient from '../EditorClient';

vi.mock('@/lib/figures/storage', () => ({
  createFigureId: () => 'new', getFigureById: vi.fn(), getSavedFigures: async () => ({ figures: [], isComplete: true }), saveFigure: vi.fn(),
}));

beforeEach(() => {
  useDataStore.setState({ parsedData: null });
  useTemplateStore.setState({ selectedTemplateId: 'bar-chart', columnMappings: {}, figureTitle: 'T' });
});

const openTab = (name: string) => fireEvent.click(screen.getByText(name));
const chooseChart = (id: string) => {
  openTab('Data');
  fireEvent.change(document.querySelector('aside select')!, { target: { value: id } });
};

describe('changing the chart type', () => {
  it('removes the annotations and axis titles that described the old chart', () => {
    render(<EditorClient />);
    openTab('Annotations');
    fireEvent.click(screen.getByText('**'));
    fireEvent.click(screen.getByText('+ Add P-Value Bracket'));
    openTab('Axes & Ticks');
    fireEvent.change(screen.getByPlaceholderText('e.g. Log2 Fold Change'), { target: { value: 'Treatment' } });

    chooseChart('line-chart');

    openTab('Annotations');
    expect(screen.queryByText(/Active Annotations/)).toBeNull();
    openTab('Axes & Ticks');
    expect((screen.getByPlaceholderText('e.g. Log2 Fold Change') as HTMLInputElement).value).toBe('');
  });

  it('offers only groups that the new chart has', () => {
    render(<EditorClient />);
    openTab('Annotations');
    fireEvent.change(document.querySelectorAll('aside select')[0]!, { target: { value: 'Drug 50uM' } });

    chooseChart('box-plot');

    openTab('Annotations');
    fireEvent.click(screen.getByText('**'));
    fireEvent.click(screen.getByText('+ Add P-Value Bracket'));
    expect(screen.getByText('Control vs Treated (**, typed by hand)')).toBeTruthy();
  });
});
