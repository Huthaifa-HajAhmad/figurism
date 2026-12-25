import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listDrafts } from '@/lib/figures/drafts';
import { figureCopies } from '@/lib/figures/local-copies';
import { splitFigure } from '@/lib/figures/table-content';
import { getFigureById, saveFigure } from '@/lib/figures/storage';
import { rememberUserId } from '@/lib/storage/current-user';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import { createAccountServer } from '@/test/account-server';
import { savedChart } from '@/test/papers';
import EditorClient from '../EditorClient';

const findTitle = (title: string) => screen.findByText(title, { selector: 'header *' });
const storedTitle = () => figureCopies.find('fig_1')?.title;

function rename(title: string) {
  fireEvent.click(screen.getByTitle('Click to rename figure'));
  const input = screen.getByPlaceholderText('Figure Title...');
  fireEvent.change(input, { target: { value: title } });
  fireEvent.keyDown(input, { key: 'Enter' });
}

/** Another tab of this browser saves the figure. */
const saveElsewhere = (title: string) => act(async () => {
  await saveFigure({ ...(await getFigureById('fig_1'))!, title });
  window.dispatchEvent(new StorageEvent('storage', { key: figureCopies.key }));
});

beforeEach(async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('null', { status: 401 })));
  localStorage.clear();
  rememberUserId(undefined);
  window.history.replaceState(null, '', '/editor/fig_1');
  useDataStore.setState({ parsedData: null, piiScanResult: null });
  useTemplateStore.setState({ selectedTemplateId: 'bar-chart', columnMappings: {}, figureTitle: '' });
  await saveFigure(savedChart('fig_1', { title: 'First' }));
  render(<EditorClient figureId="fig_1" />);
  await findTitle('First');
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it('shows the version of another tab when nothing here is unsaved', async () => {
  await saveElsewhere('Other tab');
  expect(await findTitle('Other tab')).toBeTruthy();
  expect(listDrafts()).toEqual([]);
});

it('asks before a save replaces the version of another tab, and keeps both when the user says no', async () => {
  const ask = vi.spyOn(window, 'confirm').mockReturnValue(false);
  rename('Mine');
  await saveElsewhere('Other tab');
  expect(await findTitle('Mine')).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: 'Save Figure' }));
  await waitFor(() => expect(ask).toHaveBeenCalledWith(expect.stringContaining('in another tab or on another computer')));
  expect(storedTitle()).toBe('Other tab');
  expect(listDrafts().map(({ title }) => title)).toEqual(['Mine']);

  ask.mockReturnValue(true);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Save Figure' })).toHaveProperty('disabled', false));
  fireEvent.click(screen.getByRole('button', { name: 'Save Figure' }));
  await waitFor(() => expect(storedTitle()).toBe('Mine'));
  await waitFor(() => expect(listDrafts()).toEqual([]));
});

it('does not ask when only this page saves the figure', async () => {
  const ask = vi.spyOn(window, 'confirm');
  for (const title of ['Second', 'Third']) {
    rename(title);
    fireEvent.click(await screen.findByRole('button', { name: /Save/ }));
    await waitFor(() => expect(storedTitle()).toBe(title));
    await waitFor(() => expect(screen.queryByText('Unsaved changes')).toBeNull());
  }
  expect(ask).not.toHaveBeenCalled();
});

describe('a later version in the account', () => {
  const later = splitFigure(savedChart('fig_1', { title: 'Other computer', updatedAt: '2100-01-01T00:00:00.000Z', dataSnapshot: { headers: ['dose', 'effect'], rows: [[9, 9]], isPersonalDataReviewed: true } }));
  const saveButton = () => screen.getByRole('button', { name: 'Save Figure' });

  /** Ann works on the open figure, and her account has a later version of it. */
  async function useServer(answer: (url: string, options?: RequestInit) => Response | undefined) {
    const server = createAccountServer();
    vi.stubGlobal('fetch', vi.fn(async (url: string, options?: RequestInit) => answer(url, options) ?? server.respond(url, options)));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    return server;
  }

  it('is asked about also when its table cannot be loaded', async () => {
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const server = await useServer((url) => (url.startsWith('/api/tables/') ? new Response('{}', { status: 500 }) : undefined));
    server.figures.set('fig_1', later);
    rename('Mine');
    fireEvent.click(saveButton());
    await waitFor(() => expect(ask).toHaveBeenCalled());
    expect(server.figures.get('fig_1')?.title).toBe('Other computer');
    expect(listDrafts().map(({ title }) => title)).toEqual(['Mine']);
  });

  it('that arrives during the save does not make the work here look saved', async () => {
    const tell = vi.spyOn(window, 'alert').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const server = await useServer((_url, options) => {
      if (options?.method === 'POST') {
        server.figures.set('fig_1', later);
        server.tables.set(later.tableId, later.table);
        server.tables.set(splitFigure(savedChart('fig_1')).tableId, splitFigure(savedChart('fig_1')).table);
      }
      return undefined;
    });
    rename('Mine');
    fireEvent.click(saveButton());
    await waitFor(() => expect(tell).toHaveBeenCalledWith(expect.stringContaining('Your changes are still here')));
    expect(screen.getByText('Unsaved changes')).toBeTruthy();
    expect(listDrafts().map(({ title }) => title)).toEqual(['Mine']);
  });
});
