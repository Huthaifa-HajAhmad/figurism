import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import DashboardPage from '@/app/(app)/(pages)/dashboard/page';
import { readHistory } from '@/lib/backup/backup-history';
import { writeDraft } from '@/lib/figures/drafts';
import * as files from '@/lib/export/save-figure';
import { inTableOrder } from '@/lib/figures/table-lock';
import { withBytes } from '@/lib/parser/__tests__/make-xlsx';
import { turnOnSnapshots } from '@/lib/snapshots/snapshots';
import { rememberUserId } from '@/lib/storage/current-user';
import { findProblems } from '@/test/accessibility';
import { paperWith, savedChart, storeInBrowser } from '@/test/papers';
import { createFolder, keepSettingsInMemory } from '@/test/snapshot-folder';

let download: ReturnType<typeof vi.spyOn>;
const old = { createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };

beforeEach(() => {
  localStorage.clear();
  rememberUserId(undefined);
  vi.stubGlobal('fetch', vi.fn(async (url: string) => (url === '/api/auth/session' ? new Response('null') : new Response('{}', { status: 401 }))));
  download = vi.spyOn(files, 'downloadBlob').mockImplementation(() => {});
  storeInBrowser([{ ...paperWith(), ...old }], [savedChart('a', old)]);
});
afterEach(async () => {
  cleanup();
  await inTableOrder(async () => {});
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const overview = async () => {
  const summary = await screen.findByText('Your work in this browser');
  fireEvent.click(summary);
  return within(summary.closest('details')!);
};
const rows = (view: ReturnType<typeof within>) => within(view.getByRole('list', { name: 'Papers and charts' })).getAllByRole('listitem').map((row) => row.textContent);

it('lists all work with its status, and what is not saved first', async () => {
  writeDraft(savedChart('a', { title: 'Working on it' }));
  render(<DashboardPage />);
  const view = await overview();
  expect(view.getByText(/1 paper, 1 chart and 1 unsaved change/)).toBeTruthy();
  expect(rows(view)).toEqual([expect.stringMatching(/Working on it.*Not saved/), expect.stringMatching(/My paper.*Only in this browser/)]);
  expect(view.getByRole('link', { name: 'Working on it' }).getAttribute('href')).toBe('/editor/a');
  expect(view.getByText(/No backup yet/)).toBeTruthy();
  expect(await findProblems(document.body)).toEqual([]);
});

it('suggests a backup with the facts, and then shows the file and the new status', async () => {
  render(<DashboardPage />);
  const suggestion = await screen.findByRole('region', { name: 'Suggestion' });
  expect(suggestion.textContent).toMatch(/2 papers and charts are in no backup yet/);
  fireEvent.click(within(suggestion).getByRole('button', { name: 'Make a backup' }));
  fireEvent.click(screen.getByRole('button', { name: 'Download the file' }));
  await screen.findByText(/is ready/);
  expect(download).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  await waitFor(() => expect(screen.queryByRole('region', { name: 'Suggestion' })).toBeNull());
  const view = await overview();
  expect(rows(view)).toEqual([expect.stringMatching(/In a backup/), expect.stringMatching(/In a backup/)]);
  expect(within(view.getByRole('list', { name: 'Backups' })).getByRole('listitem').textContent).toMatch(/figurism-backup-.*Downloaded.*1 paper, 1 chart/);
});

it('lets the user dismiss the suggestion', async () => {
  render(<DashboardPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Not now' }));
  expect(screen.queryByRole('region', { name: 'Suggestion' })).toBeNull();
  cleanup();
  render(<DashboardPage />);
  await screen.findByText('Your work in this browser');
  expect(screen.queryByRole('region', { name: 'Suggestion' })).toBeNull();
});

it('suggests nothing while automatic snapshots work, and lists them', async () => {
  keepSettingsInMemory();
  const place = createFolder();
  vi.stubGlobal('showDirectoryPicker', vi.fn());
  await turnOnSnapshots(place.folder);
  localStorage.setItem('figurism_saved_figures_v1', JSON.stringify([savedChart('a', old), savedChart('b', old)]));
  render(<DashboardPage />);
  const view = await overview();
  await screen.findByText(/Last snapshot/);
  expect(within(view.getByRole('list', { name: 'Backups' })).getByRole('listitem').textContent).toMatch(/figurism-snapshot-.*Automatic/);
  expect(rows(view)[0]).toMatch(/Chart b.*Only in this browser/);
  expect(screen.queryByRole('region', { name: 'Suggestion' })).toBeNull();
});

it('knows after opening a backup that the work is in that file', async () => {
  render(<DashboardPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Open backup' }));
  const { writeBackupFile } = await import('@/lib/backup/backup-file');
  const { collectWork } = await import('@/lib/backup/collect-work');
  const file = withBytes(await writeBackupFile((await collectWork()).work, new Date()), 'mine.figurism');
  localStorage.clear();
  fireEvent.change(screen.getByLabelText('Backup file'), { target: { files: [file] } });
  fireEvent.click(await screen.findByRole('button', { name: 'Add to this browser' }));
  await screen.findByText(/is in this browser now/);
  expect(readHistory(null).backups).toMatchObject([{ kind: 'opened', name: 'mine.figurism' }]);
  await waitFor(async () => expect(rows(within(screen.getByText('Your work in this browser').closest('details')!))).toEqual([
    expect.stringMatching(/In a backup/), expect.stringMatching(/In a backup/),
  ]));
});

it('asks the browser once in a while to keep the work, and does not promise it', async () => {
  const persist = vi.fn(async () => false);
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { storage: { persist, persisted: async () => false } }));
  render(<DashboardPage />);
  const view = await overview();
  expect(await view.findByText(/can clear this work by itself/)).toBeTruthy();
  expect(persist).toHaveBeenCalledTimes(1);
  cleanup();
  render(<DashboardPage />);
  await screen.findByText('Your work in this browser');
  expect(persist).toHaveBeenCalledTimes(1);
});
