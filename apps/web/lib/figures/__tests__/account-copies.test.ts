import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getUserId, rememberUserId } from '@/lib/storage/current-user';
import { tableStore } from '@/lib/storage/table-store';
import { createAccountServer, type AccountServer } from '@/test/account-server';
import { forgetAccount, listUnsavedWork, removeAccountCopies } from '../account-work';
import { getOwnDraft, listDrafts, readDraft, writeDraft } from '../drafts';
import { figureCopies } from '../local-copies';
import { deleteFigure, duplicateFigure, getFigureById, getSavedFigures, saveFigure } from '../storage';
import { splitFigure } from '../table-content';
import type { SavedFigure } from '../types';

const figure = (id: string): SavedFigure => ({
  id, title: id, templateId: 'bar-chart', journalPreset: 'ajhg',
  createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
  dataSnapshot: { headers: [], rows: [], isPersonalDataReviewed: true },
  editorState: { columnMappings: {}, styles: {}, zoom: 100 },
});

let server: AccountServer;

const shownIds = async () => (await getSavedFigures()).figures.map(({ id }) => id).sort();

beforeEach(() => {
  localStorage.clear();
  rememberUserId(undefined);
  server = createAccountServer();
  vi.stubGlobal('fetch', vi.fn(server.respond));
});

describe('a figure that was deleted on another computer', () => {
  it('does not appear again in the list, and its copy leaves this browser', async () => {
    await saveFigure(figure('a'));
    server.figures.delete('a');
    expect(await shownIds()).toEqual([]);
    expect(JSON.stringify(localStorage)).not.toContain('bar-chart');
  });

  it('cannot be opened with its address', async () => {
    await saveFigure(figure('a'));
    server.figures.delete('a');
    expect(await getFigureById('a')).toBeNull();
  });

  it('is not confused with work that the server never got', async () => {
    server.saveStatus = 500;
    await saveFigure(figure('a'));
    expect(await shownIds()).toEqual(['a']);
    expect((await getFigureById('a'))?.id).toBe('a');
  });

  it('stays when it was changed here and the server did not get the change', async () => {
    await saveFigure(figure('a'));
    server.saveStatus = 500;
    await saveFigure({ ...figure('a'), title: 'changed here' });
    server.figures.delete('a');
    expect(await shownIds()).toEqual(['a']);
  });
});

describe('the copies in this browser', () => {
  it('are removed after signing out, but the figures of a guest stay', async () => {
    server.user = null;
    await saveFigure(figure('of-guest'));
    server.user = 'ann';
    await saveFigure(figure('of-ann'));
    removeAccountCopies('ann');
    server.user = null;
    expect(await shownIds()).toEqual(['of-guest']);
  });

  it('that are not in the account yet can be listed, so that the user is asked first', async () => {
    await saveFigure(figure('uploaded'));
    server.saveStatus = 500;
    await saveFigure(figure('not-uploaded'));
    await saveFigure({ ...figure('undecided'), dataSnapshot: { headers: ['email'], rows: [] } });
    expect(listUnsavedWork('ann').map(({ id }) => id).sort()).toEqual(['not-uploaded', 'undecided']);
    expect(listUnsavedWork('bob')).toEqual([]);
  });

  it.each([['another user', 'bob'], ['a guest', null]])('are not shown to %s when the session ended without signing out', async (_who, next) => {
    server.saveStatus = 500;
    await saveFigure(figure('a'));
    server.user = next;
    expect(await shownIds()).toEqual([]);
    expect(await getFigureById('a')).toBeNull();
    server.user = 'ann';
    expect(await shownIds()).toEqual(['a']);
  });

  it('belong to the account also when the session ended before the first save', async () => {
    rememberUserId('ann');
    server.user = null;
    await saveFigure(figure('a'));
    expect(await shownIds()).toEqual([]);
    server.user = 'ann';
    expect(await shownIds()).toEqual(['a']);
  });

  it('belong to the account also when several figures are saved after the session ended', async () => {
    rememberUserId('ann');
    server.user = null;
    await saveFigure(figure('a'));
    await saveFigure(figure('b'));
    writeDraft(figure('c'));
    expect(listUnsavedWork('ann').map(({ id }) => id).sort()).toEqual(['a', 'b', 'c']);
  });

  it('are not sent to the account of another user who signed in in another tab', async () => {
    rememberUserId('ann');
    server.user = 'bob';
    expect((await saveFigure(figure('a'))).place).toBe('browser');
    // The page was opened by Ann, so this stays true after the server named Bob.
    await saveFigure(figure('b'));
    expect(server.figures.size).toBe(0);
    expect(await shownIds()).toEqual([]);
    expect(listUnsavedWork('ann')).toHaveLength(2);
  });

  it('do not come back when a save ends after signing out', async () => {
    rememberUserId('ann');
    let finish = () => {};
    const wait = new Promise<void>((resolve) => { finish = resolve; });
    vi.stubGlobal('fetch', vi.fn(async (url: string, options: RequestInit = {}) => {
      const result = await server.respond(url, options);
      if (server.figures.has('a')) await wait;
      return result;
    }));
    const saving = saveFigure(figure('a'));
    await vi.waitFor(() => expect(server.figures.has('a')).toBe(true));
    removeAccountCopies('ann');
    finish();
    await saving;
    expect(JSON.stringify(localStorage)).not.toContain('bar-chart');
  });

  it('are not sent when the user signed out before the server was asked', async () => {
    rememberUserId('ann');
    const saving = saveFigure(figure('a'));
    void forgetAccount('ann');
    // Another user signs in at once. The figure must not go to that account.
    server.user = 'bob';
    await expect(saving).rejects.toThrow('removed from this browser');
    expect(server.figures.size).toBe(0);
    expect(JSON.stringify(localStorage)).not.toContain('bar-chart');
  });

  it('are all shown when the server does not answer', async () => {
    await saveFigure(figure('a'));
    rememberUserId(undefined);
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); }));
    expect(await shownIds()).toEqual(['a']);
    expect((await getFigureById('a'))?.id).toBe('a');
  });

  it('that a user duplicates count as uploaded only when the server has the new one', async () => {
    await saveFigure(figure('a'));
    server.saveStatus = 500;
    const copy = await duplicateFigure('a');
    expect(listUnsavedWork('ann').map(({ id }) => id)).toEqual([copy!.id]);
  });

  it('are deleted together with the figure on the server', async () => {
    await saveFigure(figure('a'));
    await deleteFigure('a');
    expect(server.figures.size).toBe(0);
    expect(await shownIds()).toEqual([]);
  });
});

it('says when a figure is too large for the account, and keeps it in this browser', async () => {
  server.saveStatus = 413;
  expect((await saveFigure(figure('a'))).place).toBe('too-large');
  expect(listUnsavedWork('ann')).toHaveLength(1);
});

describe('unsaved changes', () => {
  const draftIds = async () => (await getSavedFigures()).drafts.map(({ id }) => id);

  it('are listed for their owner and not for another user of this browser', async () => {
    writeDraft({ ...figure('of_ann'), owner: 'ann' });
    server.user = null;
    await getUserId();
    writeDraft({ ...figure('of_guest'), updatedAt: '2026-01-02T00:00:00.000Z' });
    server.user = 'ann';
    expect(await draftIds()).toEqual(['of_guest', 'of_ann']);
    server.user = 'ben';
    expect(await draftIds()).toEqual(['of_guest']);
    expect(await getOwnDraft('of_ann')).toBeNull();
    expect(await getOwnDraft('of_guest')).not.toBeNull();
  });

  it('are never sent to the server', async () => {
    writeDraft({ ...figure('a'), owner: 'ann' });
    await getSavedFigures();
    expect(server.figures.size).toBe(0);
  });

  it('go away together with their figure', async () => {
    await saveFigure(figure('a'));
    writeDraft({ ...figure('a'), owner: 'ann' });
    await deleteFigure('a');
    expect(listDrafts()).toEqual([]);
  });
});

describe('the owner of a figure', () => {
  it('stays the same when the session ended before the figure is saved again', async () => {
    await saveFigure(figure('a'));
    server.user = null;
    await saveFigure(figure('a'));
    expect(listUnsavedWork('ann').map(({ id }) => id)).toEqual(['a']);
    server.user = 'ben';
    expect(await shownIds()).toEqual([]);
  });

  it('is the user who signed in on this page, also when the computer is offline', async () => {
    await getUserId();
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); }));
    await saveFigure(figure('a'));
    writeDraft(figure('b'));
    expect(listUnsavedWork('ann').map(({ id }) => id).sort()).toEqual(['a', 'b']);
  });

  it('counts when the list of the server fails, and no copy is removed then', async () => {
    await saveFigure(figure('a'));
    vi.stubGlobal('fetch', vi.fn(async (url: string) => (url === '/api/figures' ? new Response('{}', { status: 500 }) : server.respond(url))));
    expect(await shownIds()).toEqual(['a']);
    server.user = 'ben';
    expect(await getSavedFigures()).toMatchObject({ figures: [], isComplete: false });
    server.user = 'ann';
    expect(await shownIds()).toEqual(['a']);
  });
});

describe('the time of a figure', () => {
  it('never goes back when the clock of this computer is slow', async () => {
    const ahead = '2100-01-01T00:00:00.000Z';
    await saveFigure(figure('a'));
    const record = splitFigure({ ...figure('a'), updatedAt: ahead });
    server.figures.set('a', record);
    figureCopies.write(record, { owner: 'ann', isUploaded: true });
    server.saveStatus = 413;
    await saveFigure({ ...figure('a'), title: 'Newer work' });
    expect((await getFigureById('a'))?.title).toBe('Newer work');
  });
});

it('a full browser storage does not keep an old copy in front of the version in the account', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  figureCopies.write(splitFigure({ ...figure('a'), title: 'Old', updatedAt: '2100-01-01T00:00:00.000Z' }), { owner: 'ann' });
  const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation((_key, value) => {
    if (value.includes('New')) throw new Error('QuotaExceededError');
    localStorage.clear();
  });
  expect((await saveFigure({ ...figure('a'), title: 'New' })).place).toBe('account');
  full.mockRestore();
  expect((await getFigureById('a'))?.title).toBe('New');
});

describe('work without a known owner', () => {
  it('belongs to the owner of the saved figure when the session has ended', async () => {
    await saveFigure(figure('a'));
    server.user = null;
    await getUserId();
    writeDraft({ ...figure('a'), title: 'After the session' });
    expect(readDraft('a')?.owner).toBe('ann');
    server.user = 'ben';
    expect((await getSavedFigures()).drafts).toEqual([]);
  });

  it('belongs to the user that the server named with the list', async () => {
    await saveFigure(figure('a'));
    rememberUserId(undefined);
    await getSavedFigures();
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); }));
    const copy = await duplicateFigure('a');
    expect(listUnsavedWork('ann').map(({ id }) => id)).toEqual([copy!.id]);
  });
});

it('a table that is being stored while the user signs out does not stay in this browser', async () => {
  rememberUserId('ann');
  const write = tableStore.write;
  let finish = () => {};
  const wait = new Promise<void>((resolve) => { finish = resolve; });
  const slow = vi.spyOn(tableStore, 'write').mockImplementationOnce(async (table) => { await wait; await write(table); });
  const saving = saveFigure({ ...figure('a'), dataSnapshot: { headers: ['secret'], rows: [[1]], isPersonalDataReviewed: true } });
  const isRefused = expect(saving).rejects.toThrow('removed from this browser');
  await vi.waitFor(() => expect(slow).toHaveBeenCalled());
  const forgetting = forgetAccount('ann');
  await new Promise((resolve) => { setTimeout(resolve, 20); });
  finish();
  await Promise.all([isRefused, forgetting]);
  expect(await tableStore.listOf('ann')).toEqual([]);
});
