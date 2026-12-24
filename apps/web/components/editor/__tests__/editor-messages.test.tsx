import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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

  it('tells a guest that the figure is saved in this browser', async () => {
    render(<EditorClient />);
    fireEvent.click(screen.getByTitle('Save figure to workspace'));
    expect(await screen.findByText('Saved in this browser')).toBeTruthy();
  });
});
