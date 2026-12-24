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

describe('fields of the Annotations tab', () => {
  it('keep unfinished input when the user looks at another tab', () => {
    render(<EditorClient />);
    openTab('Annotations');
    fireEvent.change(screen.getByPlaceholderText('e.g. p = 0.002'), { target: { value: 'p = 0.01' } });
    fireEvent.change(screen.getByPlaceholderText(/Treated/), { target: { value: 'My note' } });

    openTab('Margins');
    openTab('Annotations');

    expect((screen.getByPlaceholderText('e.g. p = 0.002') as HTMLInputElement).value).toBe('p = 0.01');
    expect((screen.getByPlaceholderText(/Treated/) as HTMLInputElement).value).toBe('My note');
  });

  it('keep the bracket input after adding a bracket, and clear the text after adding a label', () => {
    render(<EditorClient />);
    openTab('Annotations');
    fireEvent.click(screen.getByText('**'));
    fireEvent.click(screen.getByText('+ Add P-Value Bracket'));
    fireEvent.change(screen.getByPlaceholderText(/Treated/), { target: { value: 'My note' } });
    fireEvent.click(screen.getByText('+ Add Text Label'));

    expect(screen.getByText('Active Annotations (2)')).toBeTruthy();
    expect((screen.getByPlaceholderText('e.g. p = 0.002') as HTMLInputElement).value).toBe('**');
    expect((screen.getByPlaceholderText(/Treated/) as HTMLInputElement).value).toBe('');
  });
});
