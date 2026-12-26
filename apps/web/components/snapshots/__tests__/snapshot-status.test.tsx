import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import DashboardPage from '@/app/(app)/(pages)/dashboard/page';
import { KEEP_WORK_NOW } from '@/lib/figures/account-work';
import { inTableOrder } from '@/lib/figures/table-lock';
import * as snapshots from '@/lib/snapshots/snapshots';
import { rememberUserId } from '@/lib/storage/current-user';
import { findProblems } from '@/test/accessibility';
import { savedChart, storeInBrowser } from '@/test/papers';
import { createFolder, keepSettingsInMemory } from '@/test/snapshot-folder';
import { SnapshotKeeper } from '../SnapshotKeeper';

let place: ReturnType<typeof createFolder>;
const picker = vi.fn();

beforeEach(() => {
  localStorage.clear();
  rememberUserId(undefined);
  vi.stubGlobal('fetch', vi.fn(async (url: string) => (url === '/api/auth/session' ? new Response('null') : new Response('{}', { status: 401 }))));
  keepSettingsInMemory();
  place = createFolder();
  picker.mockReset().mockImplementation(async () => place.folder);
  vi.stubGlobal('showDirectoryPicker', picker);
  storeInBrowser([], [savedChart('a')]);
});
afterEach(async () => {
  cleanup();
  await inTableOrder(async () => {});
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function openDialog() {
  render(<DashboardPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Turn on automatic snapshots' }));
}
const chooseFolder = () => fireEvent.click(screen.getByRole('button', { name: 'Choose a folder' }));

it('explains what is stored before it asks for a folder, and then shows the last snapshot', async () => {
  await openDialog();
  expect(screen.getByText(/not encrypted/).textContent).toMatch(/OneDrive/);
  expect(await findProblems(document.body)).toEqual([]);
  expect(picker).not.toHaveBeenCalled();
  chooseFolder();
  expect((await screen.findByText(/Last snapshot/)).textContent).toContain('Backups');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(place.files.size).toBe(1);
});

it('changes nothing when the user closes the window of the browser', async () => {
  picker.mockRejectedValue(new DOMException('Closed', 'AbortError'));
  await openDialog();
  chooseFolder();
  await act(async () => {});
  expect(screen.getByRole('button', { name: 'Choose a folder' })).toHaveProperty('disabled', false);
  expect(screen.queryByRole('alert')).toBeNull();
});

it('asks for the permission again with one click', async () => {
  await snapshots.turnOnSnapshots(place.folder);
  place.permission = 'prompt';
  render(<><SnapshotKeeper /><DashboardPage /></>);
  expect((await screen.findByRole('alert')).textContent).toMatch(/asks for your permission again/);
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  expect(screen.getByText(/Last snapshot/)).toBeTruthy();
});

it('says the truth when the first snapshot fails', async () => {
  place.isFull = true;
  await openDialog();
  chooseFolder();
  expect((await screen.findByRole('alert')).textContent).toMatch(/could not be saved/);
  expect(screen.getByText(/No snapshot yet/).textContent).not.toMatch(/first work/);
});

it('can be turned off', async () => {
  await snapshots.turnOnSnapshots(place.folder);
  vi.stubGlobal('confirm', () => true);
  render(<DashboardPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Turn off' }));
  expect(await screen.findByRole('button', { name: 'Turn on automatic snapshots' })).toBeTruthy();
});

it('says in the backup window why this browser cannot do it', async () => {
  vi.stubGlobal('showDirectoryPicker', undefined);
  render(<DashboardPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Download backup' }));
  expect(screen.getByText(/does not let a website write into a folder/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Turn on automatic snapshots' })).toBeNull();
});

it('saves when the page is hidden, and looks for changes again and again', async () => {
  const save = vi.spyOn(snapshots, 'saveSnapshot').mockResolvedValue();
  vi.useFakeTimers();
  render(<SnapshotKeeper />);
  expect(save).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(60_000);
  expect(save).toHaveBeenCalledTimes(2);
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
  document.dispatchEvent(new Event('visibilitychange'));
  expect(save).toHaveBeenLastCalledWith({ isLeaving: true });
  vi.useRealTimers();
});

it('lets the open page store its last change before it saves', () => {
  const order: string[] = [];
  const keep = () => order.push('keep');
  window.addEventListener(KEEP_WORK_NOW, keep);
  render(<SnapshotKeeper />);
  vi.spyOn(snapshots, 'saveSnapshot').mockImplementation(async () => { order.push('save'); });
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
  document.dispatchEvent(new Event('visibilitychange'));
  window.removeEventListener(KEEP_WORK_NOW, keep);
  expect(order).toEqual(['keep', 'save']);
});

it('does nothing in a browser that cannot write into a folder', () => {
  vi.stubGlobal('showDirectoryPicker', undefined);
  const save = vi.spyOn(snapshots, 'saveSnapshot');
  render(<SnapshotKeeper />);
  expect(save).not.toHaveBeenCalled();
});
