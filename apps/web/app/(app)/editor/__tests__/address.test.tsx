import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { listDrafts } from '@/lib/figures/drafts';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import { goTo } from '@/test/address';
import { savedChart, storeInBrowser } from '@/test/papers';
import EditorPage from '../page';

vi.mock('next/navigation', async () => (await import('@/test/address')).navigation);

const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
const findTitle = (title: string) => screen.findByText(title, { selector: 'header *' });
const address = () => window.location.pathname;

function rename(title: string) {
  fireEvent.click(screen.getByTitle('Click to rename figure'));
  const input = screen.getByPlaceholderText('Figure Title...');
  fireEvent.change(input, { target: { value: title } });
  fireEvent.keyDown(input, { key: 'Enter' });
}

async function open(path: string, title: string) {
  window.history.replaceState(null, '', path);
  render(<EditorPage />);
  await findTitle(title);
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('null')));
  storeInBrowser([], [savedChart('a'), savedChart('b')]);
  useDataStore.setState({ parsedData: null, piiScanResult: null });
  useTemplateStore.setState({ selectedTemplateId: 'bar-chart', columnMappings: {}, figureTitle: 'New figure' });
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

it('is built without knowing the figure, so it shows neither a figure nor the example data', () => {
  window.history.replaceState(null, '', '/editor/a');
  const page = renderToString(<EditorPage />);
  expect(page).toContain('The figure is loading.');
  expect(page).not.toMatch(/example data|New figure/);
});

it('goes on with the same work when the editor writes the address of a new figure', async () => {
  await open('/editor', 'New figure');
  rename('Second title');
  await waitFor(() => expect(address()).toBe(`/editor/${listDrafts()[0]?.id}`));
  expect(button('Undo').disabled).toBe(false);

  // Nothing is left to keep, so the address of the draft goes away, and "Redo" still works.
  fireEvent.click(button('Undo'));
  await waitFor(() => expect(address()).toBe('/editor'));
  fireEvent.click(button('Redo'));
  expect(await findTitle('Second title')).toBeTruthy();

  fireEvent.click(button('Save Figure'));
  await waitFor(() => expect(screen.queryByText('Unsaved changes')).toBeNull());
  expect(address()).toMatch(/^\/editor\/fig_/);
  expect(button('Undo').disabled).toBe(false);
});

it('starts again for another figure', async () => {
  await open('/editor/a', 'Chart a');
  rename('Changed');
  await goTo('/editor/b');
  expect(await findTitle('Chart b')).toBeTruthy();
  expect(button('Undo').disabled).toBe(true);
  // The change of the first figure is kept as unsaved work.
  expect(listDrafts().map(({ id, title }) => [id, title])).toEqual([['a', 'Changed']]);
  await goTo('/editor');
  expect(await findTitle('New figure')).toBeTruthy();
});
