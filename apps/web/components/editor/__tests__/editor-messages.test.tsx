import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import EditorClient from '@/app/(app)/editor/EditorClient';
import { parseText } from '@/lib/parser/csv-parser';
import { useDataStore } from '@/stores/data-store';

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn(async () => new Response('null', { status: 200 })));
  useDataStore.getState().resetData();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('messages of the editor', () => {
  it('says that a figure shows example data, until the user loads a table', () => {
    render(<EditorClient />);
    expect(screen.queryByText(/example data, not your own/)).not.toBeNull();
    cleanup();

    useDataStore.getState().loadData(parseText('group,score\na,1\nb,2'));
    render(<EditorClient />);
    expect(screen.queryByText(/example data, not your own/)).toBeNull();
  });

  it('still says so after the example was saved and opened again', async () => {
    render(<EditorClient />);
    fireEvent.click(screen.getByTitle('Save figure to workspace'));
    await screen.findByText('Saved in this browser');
    cleanup();

    const [saved] = JSON.parse(localStorage.getItem('figurism_saved_figures_v1')!);
    useDataStore.getState().loadData(parseText('group,score\na,1\nb,2'));
    render(<EditorClient figureId={saved.id} />);
    expect(await screen.findByText(/example data, not your own/)).toBeTruthy();
    expect(useDataStore.getState().parsedData).toBeNull();
  });

  it('tells a guest that the figure is saved in this browser', async () => {
    render(<EditorClient />);
    fireEvent.click(screen.getByTitle('Save figure to workspace'));
    expect(await screen.findByText('Saved in this browser')).toBeTruthy();
  });
});

describe('saving personal data to an account', () => {
  const sentFigures = () =>
    vi.mocked(fetch).mock.calls.flatMap(([, options]) => (options?.body ? [String(options.body)] : []));
  const save = () => fireEvent.click(screen.getByTitle('Save figure to workspace'));

  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async (url: string, options?: RequestInit) => {
      const body = url === '/api/auth/session' ? { user: { id: 'u' } } : { persisted: true, figure: JSON.parse(String(options?.body)) };
      return new Response(JSON.stringify(body));
    }));
    useDataStore.getState().loadData(parseText('email,group,score\njane@x.org,a,1\nben@x.org,b,2'));
    render(<EditorClient />);
  });

  it('waits for the decision of the user, and then sends the table without the removed values', async () => {
    save();
    expect(await screen.findByRole('dialog', { name: 'Review Personal Data' })).toBeTruthy();
    expect(sentFigures()).toEqual([]);

    fireEvent.click(screen.getByText('Strip Selected Columns'));
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(screen.getByTitle('Save figure to workspace')).toHaveProperty('disabled', false));
    save();
    await waitFor(() => expect(sentFigures()).toHaveLength(1));
    expect(sentFigures()[0]).not.toContain('jane@x.org');
  });

  it('does not send a removed name that is left in an annotation, and undo does not bring it back', async () => {
    fireEvent.change(screen.getByLabelText('Chart Template'), { target: { value: 'volcano-plot' } });
    fireEvent.click(screen.getByRole('tab', { name: /Annot/ }));
    for (const name of ['jane@x.org', 'ben@x.org']) {
      fireEvent.change(screen.getByLabelText('Manual Callout Pin'), { target: { value: name } });
      fireEvent.click(screen.getByText('+ Pin'));
    }
    save();
    fireEvent.click(await screen.findByText('Strip Selected Columns'));
    // One step back, there was a pin on the first person.
    fireEvent.click(screen.getByLabelText('Undo'));
    await waitFor(() => expect(screen.getByTitle('Save figure to workspace')).toHaveProperty('disabled', false));
    save();
    await waitFor(() => expect(sentFigures()).toHaveLength(1));
    expect(sentFigures()[0]).not.toContain('jane@x.org');
  });

  it('accepts the decision to keep the values', async () => {
    save();
    fireEvent.click(await screen.findByText('Skip (Keep Original)'));
    await waitFor(() => expect(screen.getByTitle('Save figure to workspace')).toHaveProperty('disabled', false));
    save();
    await waitFor(() => expect(sentFigures()).toHaveLength(1));
  });
});
