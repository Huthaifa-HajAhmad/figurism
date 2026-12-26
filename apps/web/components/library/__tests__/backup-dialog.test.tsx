import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import DashboardPage from '@/app/(app)/(pages)/dashboard/page';
import * as work from '@/lib/backup/collect-work';
import * as files from '@/lib/export/save-figure';
import { findProblems } from '@/test/accessibility';
import { paperWith, savedChart, storeInBrowser } from '@/test/papers';

let download: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })));
  download = vi.spyOn(files, 'downloadBlob').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function openDialog() {
  render(<DashboardPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Download backup' }));
}
const startDownload = () => fireEvent.click(screen.getByRole('button', { name: 'Download the file' }));

it('warns about the research data before it downloads anything', async () => {
  storeInBrowser([paperWith()], [savedChart('a')]);
  await openDialog();
  expect(screen.getByText(/not encrypted/)).toBeTruthy();
  expect(download).not.toHaveBeenCalled();
  expect(await findProblems(document.body)).toEqual([]);
  startDownload();
  expect(await screen.findByText(/The file with 1 paper, 1 chart and 0 unsaved changes/)).toBeTruthy();
  expect(download).toHaveBeenCalledWith(expect.any(Blob), expect.stringMatching(/^figurism-backup-.*\.figurism$/));
});

/** Stores a chart whose table is nowhere. */
function storeWithLostTable(...others: ReturnType<typeof savedChart>[]) {
  const { dataSnapshot, ...record } = savedChart('lost');
  localStorage.setItem('figurism_saved_figures_v1', JSON.stringify([{ ...record, tableId: 'f'.repeat(64), tableFacts: { fileName: dataSnapshot.fileName } }, ...others]));
}

it('names a chart that could not be put into the file', async () => {
  storeWithLostTable(savedChart('a'));
  await openDialog();
  startDownload();
  expect((await screen.findByRole('alert')).textContent).toContain('Chart lost');
  expect(download).toHaveBeenCalledTimes(1);
});

it('makes no file when nothing could be read, and lets the user try again', async () => {
  storeWithLostTable();
  await openDialog();
  startDownload();
  expect((await screen.findByRole('alert')).textContent).toMatch(/No file was made.*Chart lost/);
  expect(download).not.toHaveBeenCalled();
  expect(screen.queryByText(/is ready/)).toBeNull();
  expect(screen.getByRole('button', { name: 'Download the file' })).toHaveProperty('disabled', false);
});

it('downloads nothing after the user closed the window', async () => {
  storeInBrowser([], [savedChart('a')]);
  await openDialog();
  const collect = vi.spyOn(work, 'collectWork');
  startDownload();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  await act(async () => { await collect.mock.results[0].value; });
  expect(download).not.toHaveBeenCalled();
});

it('moves the keyboard to "Close" when the file is ready', async () => {
  storeInBrowser([], [savedChart('a')]);
  await openDialog();
  startDownload();
  await screen.findByText(/is ready/);
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
});

it('says when the file could not be made', async () => {
  storeInBrowser([], [savedChart('a')]);
  await openDialog();
  download.mockImplementation(() => { throw new Error('No space'); });
  startDownload();
  expect((await screen.findByRole('alert')).textContent).toMatch(/could not be made/);
});

it('offers no backup when there is nothing to save', async () => {
  render(<DashboardPage />);
  await screen.findByText('Nothing here yet');
  expect(screen.queryByRole('button', { name: 'Download backup' })).toBeNull();
});
