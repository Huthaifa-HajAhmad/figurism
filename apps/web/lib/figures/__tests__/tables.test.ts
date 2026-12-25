import { beforeEach, describe, expect, it, vi } from 'vitest';
import { rememberUserId } from '@/lib/storage/current-user';
import { tableStore } from '@/lib/storage/table-store';
import { createAccountServer, type AccountServer } from '@/test/account-server';
import { savedChart } from '@/test/papers';
import { forgetAccount } from '../account-work';
import { getOwnDraft, readDraft, writeDraft } from '../drafts';
import { figureCopies } from '../local-copies';
import { deleteFigure, duplicateFigure, getFigureById, getSavedFigures, saveFigure } from '../storage';
import { tableIdOf } from '../table-content';
import { dropTable, readTable } from '../tables';
import type { SavedFigure } from '../types';
import { discardDraft, forgetOldTables } from '../unused-tables';

const table = (value: number) => ({ headers: ['dose', 'effect'], rows: [[1, value]], isPersonalDataReviewed: true });
const chart = (id: string, value = 1, changes: Partial<SavedFigure> = {}) => savedChart(id, { dataSnapshot: table(value), ...changes });
const isStored = (value: number) => tableStore.has(tableIdOf(table(value)));
const inSmallStorage = () => Object.values(localStorage).join('\n');

let server: AccountServer;

beforeEach(async () => {
  localStorage.clear();
  rememberUserId(undefined);
  for (const value of [1, 2]) await dropTable(tableIdOf(table(value)));
  server = createAccountServer();
  server.user = null;
  vi.stubGlobal('fetch', vi.fn(server.respond));
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('the table of a chart', () => {
  it('is outside of the small storage, and comes back with the chart', async () => {
    await saveFigure(chart('a', 1));
    expect(inSmallStorage()).not.toContain('"rows"');
    expect((await getFigureById('a'))?.dataSnapshot).toMatchObject(table(1));
  });

  it('is stored once for all charts that show it, and leaves with the last one', async () => {
    await saveFigure(chart('a', 1));
    const copy = await duplicateFigure('a');
    await deleteFigure('a');
    expect((await getFigureById(copy!.id))?.dataSnapshot.rows).toEqual([[1, 1]]);
    await deleteFigure(copy!.id);
    expect(await isStored(1)).toBe(false);
  });

  it('leaves when the chart gets another one, because it can hold names that the user has just removed', async () => {
    await saveFigure(chart('a', 1));
    await saveFigure(chart('a', 2));
    expect([await isStored(1), await isStored(2)]).toEqual([false, true]);
  });

  it('stays in the chart when the browser has no large storage', async () => {
    vi.spyOn(tableStore, 'write').mockRejectedValueOnce(new Error('No IndexedDB'));
    await saveFigure(chart('a', 1));
    expect(inSmallStorage()).toContain('"rows"');
    expect((await getFigureById('a'))?.dataSnapshot.rows).toEqual([[1, 1]]);
  });

  it('moves out of a chart that an earlier version of the app stored', async () => {
    localStorage.setItem(figureCopies.key, JSON.stringify([chart('a', 1, { title: 'From last month' })]));
    localStorage.setItem('figurism_draft_v1:b', JSON.stringify(chart('b', 2)));
    expect((await getSavedFigures()).figures).toMatchObject([{ id: 'a', title: 'From last month' }]);
    expect(inSmallStorage()).not.toContain('"rows"');
    expect((await getFigureById('a'))?.dataSnapshot).toMatchObject(table(1));
    expect((await getOwnDraft('b'))?.dataSnapshot).toMatchObject(table(2));
  });

  it('is removed after a day when nothing shows it', async () => {
    const put = (value: number, keptAt: number) => tableStore.write({ id: tableIdOf(table(value)), text: '{}', owner: '', keptAt });
    await put(1, Date.now() - 25 * 60 * 60 * 1000);
    await put(2, Date.now());
    await forgetOldTables();
    expect([await isStored(1), await isStored(2)]).toEqual([false, true]);
  });
});

describe('a table that a chart needs', () => {
  it('stays when the last other chart of it is deleted at the same moment', async () => {
    await saveFigure(chart('a', 1));
    const [copy] = await Promise.all([duplicateFigure('a'), deleteFigure('a')]);
    expect((await getFigureById(copy!.id))?.dataSnapshot.rows).toEqual([[1, 1]]);
  });

  it('stays when the other chart gets another table at the same moment', async () => {
    await saveFigure(chart('a', 1));
    await Promise.all([saveFigure(chart('a', 2)), saveFigure(chart('b', 1))]);
    expect((await getFigureById('b'))?.dataSnapshot.rows).toEqual([[1, 1]]);
  });

  it('is written again with a draft when another tab removed it', async () => {
    await saveFigure(chart('a', 1));
    await tableStore.remove(tableIdOf(table(1)));
    writeDraft(chart('b', 1));
    expect(readDraft('b')?.table?.rows).toEqual([[1, 1]]);
    await vi.waitFor(() => expect(readDraft('b')?.table).toBeUndefined());
    expect(await isStored(1)).toBe(true);
  });

  it('leaves with a discarded draft', async () => {
    writeDraft(chart('a', 1));
    await vi.waitFor(() => expect(readDraft('a')?.table).toBeUndefined());
    await discardDraft('a');
    expect(await isStored(1)).toBe(false);
  });
});

describe('the table of a draft', () => {
  it('is in the draft until the large storage has it, so that closing the page loses nothing', async () => {
    writeDraft(chart('a', 1));
    expect(readDraft('a')?.table?.rows).toEqual([[1, 1]]);
    await vi.waitFor(() => expect(readDraft('a')?.table).toBeUndefined());
    expect((await getOwnDraft('a'))?.dataSnapshot).toMatchObject(table(1));
  });

  it('makes a draft possible that is too large for the small storage', async () => {
    const setItem = Storage.prototype.setItem;
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      if (value.includes('"rows"')) throw new Error('QuotaExceededError');
      setItem.call(this, key, value);
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    writeDraft(chart('a', 1));
    await vi.waitFor(() => expect(readDraft('a')).not.toBeNull());
    full.mockRestore();
    expect((await getOwnDraft('a'))?.dataSnapshot).toMatchObject(table(1));
  });

  it('does not bring back a draft that another tab removed', async () => {
    writeDraft(chart('a', 1));
    localStorage.clear();
    await vi.waitFor(async () => expect(await isStored(1)).toBe(true));
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(readDraft('a')).toBeNull();
  });

  it('never replaces a draft that another tab wrote in the meantime', async () => {
    writeDraft(chart('a', 1, { title: 'This tab' }));
    localStorage.setItem('figurism_draft_v1:a', JSON.stringify({ ...readDraft('a')!, title: 'Other tab' }));
    await vi.waitFor(async () => expect(await isStored(1)).toBe(true));
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(readDraft('a')?.title).toBe('Other tab');
  });

  it('never replaces a later change of the draft', async () => {
    writeDraft(chart('a', 1, { title: 'First' }));
    writeDraft(chart('a', 2, { title: 'Second' }));
    await vi.waitFor(() => expect(readDraft('a')?.table).toBeUndefined());
    expect(await getOwnDraft('a')).toMatchObject({ title: 'Second', dataSnapshot: table(2) });
  });
});

describe('a signed-in user', () => {
  beforeEach(() => { server.user = 'ann'; });

  it('sends a table once, and lists the charts without tables', async () => {
    await saveFigure(chart('a', 1));
    server.requests = [];
    await saveFigure(chart('a', 1, { title: 'New title' }));
    expect(server.requests.filter((request) => request.startsWith('POST'))).toHaveLength(1);
    await getSavedFigures();
    expect(server.requests.filter((request) => request.includes('/api/tables'))).toEqual([]);
  });

  it('opens a chart of another computer, and this browser keeps no copy of its table', async () => {
    await saveFigure(chart('a', 1));
    localStorage.clear();
    await dropTable(tableIdOf(table(1)));
    expect((await getFigureById('a'))?.dataSnapshot).toMatchObject(table(1));
    expect(await isStored(1)).toBe(false);
  });

  it('leaves no table in this browser after signing out, but the tables of guests stay', async () => {
    server.user = null;
    await saveFigure(chart('guest', 2));
    server.user = 'ann';
    await saveFigure(chart('a', 1));
    await forgetAccount('ann');
    expect([await isStored(1), await isStored(2)]).toEqual([false, true]);
    expect((await readTable({ tableId: tableIdOf(table(2)) }))?.rows).toEqual([[1, 2]]);
  });

  it('leaves no table in this browser when the chart was deleted on another computer', async () => {
    await saveFigure(chart('a', 1));
    server.figures.delete('a');
    await getSavedFigures();
    await vi.waitFor(async () => expect(await isStored(1)).toBe(false));
  });

  it('gets waiting work into the account when the list is opened again', async () => {
    server.saveStatus = 500;
    expect((await saveFigure(chart('a', 1))).place).toBe('browser');
    server.saveStatus = 200;
    await getSavedFigures();
    await vi.waitFor(() => expect(figureCopies.find('a')?.isUploaded).toBe(true));
    expect([server.figures.size, server.tables.size]).toEqual([1, 1]);
  });

  it('does not send waiting work with undecided personal data', async () => {
    await saveFigure(chart('a', 1, { dataSnapshot: { ...table(1), isPersonalDataReviewed: undefined } }));
    await getSavedFigures();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(server.requests.filter((request) => request.startsWith('POST'))).toEqual([]);
  });
});
