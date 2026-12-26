import React from 'react';
import { cleanup, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import DashboardPage from '@/app/(app)/(pages)/dashboard/page';
import { usePaper } from '@/components/papers/usePaper';
import { writeBackupFile } from '@/lib/backup/backup-file';
import { collectWork } from '@/lib/backup/collect-work';
import * as restore from '@/lib/backup/restore-work';
import * as files from '@/lib/export/save-figure';
import { withBytes } from '@/lib/parser/__tests__/make-xlsx';
import { findProblems } from '@/test/accessibility';
import { paperWith, savedChart, storedPapers, storeInBrowser } from '@/test/papers';

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const paper = paperWith();

/** A backup with one paper and one chart. The browser is empty afterwards. */
async function makeFile() {
  storeInBrowser([paper], [savedChart('a')]);
  const bytes = await writeBackupFile((await collectWork()).work, new Date('2026-12-26T10:00:00Z'));
  localStorage.clear();
  return withBytes(bytes, 'my.figurism');
}

async function choose(file: File) {
  render(<DashboardPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Open backup' }));
  fireEvent.change(screen.getByLabelText('Backup file'), { target: { files: [file] } });
}
const add = () => fireEvent.click(screen.getByRole('button', { name: 'Add to this browser' }));

it('shows what is in the file, and adds it only after a click', async () => {
  await choose(await makeFile());
  expect(await screen.findByText(/New in this browser: 1 paper and 1 chart/)).toBeTruthy();
  expect(await findProblems(document.body)).toEqual([]);
  expect(localStorage.getItem('figurism_papers_v1')).toBeNull();
  add();
  expect(await screen.findByText(/is in this browser now/)).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
  expect(await screen.findByRole('region', { name: 'My paper' })).toBeTruthy(); // The page shows it without loading again.
});

it('says when everything is here already', async () => {
  const file = await makeFile();
  storeInBrowser([paper], [savedChart('a')]);
  await choose(file);
  expect(await screen.findByText(/Everything in this file is already in this browser/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Add to this browser' })).toBeNull();
});

it.each([['This browser', 'New title'], ['The file', 'My paper']])('asks about a paper that is different, and "%s" gives "%s"', async (choice, title) => {
  const file = await makeFile();
  storeInBrowser([{ ...paper, title: 'New title' }]);
  await choose(file);
  const options = within(await screen.findByRole('group', { name: 'Version of My paper' }));
  expect(options.getByRole('button', { name: 'This browser' }).getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(options.getByRole('button', { name: choice }));
  add();
  await screen.findByText(/is in this browser now/);
  expect(storedPapers().map((stored) => stored.title)).toEqual([title]);
});

it('refuses another file and lets the user choose again', async () => {
  const file = await makeFile();
  await choose(withBytes(new Uint8Array([1, 2, 3]), 'table.xlsx'));
  expect((await screen.findByRole('alert')).textContent).toMatch(/not a Figurism backup/);
  fireEvent.change(screen.getByLabelText('Backup file'), { target: { files: [file] } });
  expect(await screen.findByText(/New in this browser/)).toBeTruthy();
});

it.each<[restore.RestoreResult, RegExp]>([
  ['full', /no space.*Nothing has changed/],
  ['changed', /changed in the meantime.*Nothing has been added/],
  [{ open: ['My paper'] }, /open in another tab: My paper/],
])('explains why nothing was added: %j', async (result, message) => {
  const file = await makeFile();
  vi.spyOn(restore, 'restoreWork').mockResolvedValue(result);
  await choose(file);
  await screen.findByText(/New in this browser/);
  add();
  expect((await screen.findByRole('alert')).textContent).toMatch(message);
  expect(screen.getByRole('button', { name: 'Add to this browser' })).toHaveProperty('disabled', false);
});

it('asks again when the work changed after the user chose the file', async () => {
  const file = await makeFile();
  storeInBrowser([{ ...paper, title: 'New title' }]);
  await choose(file);
  fireEvent.click(await screen.findByRole('button', { name: 'The file' }));
  storeInBrowser([{ ...paper, title: 'Even newer', updatedAt: new Date(Date.now() + 1000).toISOString() }]);
  add();
  expect((await screen.findByRole('alert')).textContent).toMatch(/changed in the meantime/);
  expect(screen.getByRole('button', { name: 'This browser' }).getAttribute('aria-pressed')).toBe('true');
  expect(storedPapers()[0].title).toBe('Even newer');
});

it('keeps the keyboard in the window after each step', async () => {
  const file = await makeFile();
  await choose(withBytes(new Uint8Array([1, 2, 3]), 'table.xlsx'));
  await screen.findByRole('alert');
  expect(document.activeElement).toBe(screen.getByLabelText('Backup file'));
  fireEvent.change(screen.getByLabelText('Backup file'), { target: { files: [file] } });
  await screen.findByText(/New in this browser/);
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Open backup' }));
});

it('does not say that everything is here when the file cannot be read', async () => {
  const strange = { ...paper, journal: 'unknown' as never };
  await choose(withBytes(await writeBackupFile({ papers: [strange], charts: [], drafts: [], tables: {} }, new Date()), 'my.figurism'));
  expect(await screen.findByText(/Nothing in this file can be added/)).toBeTruthy();
  expect(screen.queryByText(/already in this browser/)).toBeNull();
});

it('says that a list is damaged, on the page and in a new backup', async () => {
  vi.spyOn(files, 'downloadBlob').mockImplementation(() => {});
  storeInBrowser([paper]);
  localStorage.setItem('figurism_saved_figures_v1', '[{"id":');
  render(<DashboardPage />);
  expect((await screen.findByText(/cannot read its list of charts/)).textContent).toMatch(/backup/);
  fireEvent.click(screen.getByRole('button', { name: 'Download backup' }));
  fireEvent.click(screen.getByRole('button', { name: 'Download the file' }));
  expect(await screen.findByText(/The file does not hold your charts/)).toBeTruthy();
});

it('tells other tabs that a paper is open, until its page closes', async () => {
  const held = new Set<string>();
  const request = async (name: string, _: unknown, task: () => Promise<void>) => {
    held.add(name);
    await task();
    held.delete(name);
  };
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { locks: { request } }));
  const { unmount } = renderHook(() => usePaper(paper.id));
  expect(held.has(`figurism-open:${paper.id}`)).toBe(true);
  unmount();
  await waitFor(() => expect(held.has(`figurism-open:${paper.id}`)).toBe(false));
});
