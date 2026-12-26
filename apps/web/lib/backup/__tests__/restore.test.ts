import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listDrafts, readDraft, writeDraft } from '@/lib/figures/drafts';
import { figureCopies } from '@/lib/figures/local-copies';
import { deleteFigure, getFigureById, getSavedFigures, saveFigure } from '@/lib/figures/storage';
import { tableIdOf } from '@/lib/figures/table-content';
import { dropTable } from '@/lib/figures/tables';
import { inTableOrder } from '@/lib/figures/table-lock';
import type { SavedFigure } from '@/lib/figures/types';
import { getPaper, paperCopies, savePaper } from '@/lib/papers/storage';
import type { Paper } from '@/lib/papers/paper';
import { rememberUserId } from '@/lib/storage/current-user';
import { tableStore } from '@/lib/storage/table-store';
import { createAccountServer, type AccountServer } from '@/test/account-server';
import { paperWith, savedChart } from '@/test/papers';
import { readHistory } from '../backup-history';
import { writeBackupFile } from '../backup-file';
import { collectWork } from '../collect-work';
import { compareWork, type ComparedWork } from '../compare-work';
import { readBackupFile, type Backup } from '../read-backup';
import { listWork } from '../work-status';
import { recordOpened, restoreWork } from '../restore-work';

const table = (value: number) => ({ headers: ['dose', 'effect'], rows: [[1, value]], isPersonalDataReviewed: true });
const chart = (id: string, value = 1, changes: Partial<SavedFigure> = {}) => savedChart(id, { dataSnapshot: table(value), ...changes });
const VALUES = [1, 2, 3];

let server: AccountServer;
let paper: Paper;

async function emptyBrowser() {
  await inTableOrder(async () => {});
  localStorage.clear();
  for (const value of VALUES) await dropTable(tableIdOf(table(value)));
}

async function makeBackup(): Promise<Backup> {
  await inTableOrder(async () => {});
  return await readBackupFile(await writeBackupFile((await collectWork()).work, new Date())) as Backup;
}

const statuses = ({ papers, charts }: ComparedWork) => Object.fromEntries([...papers, ...charts].map(({ id, status }) => [id, status]));
const contentOfBrowser = () => JSON.stringify(Object.entries(localStorage).sort());

async function restore(backup: Backup, fromFile: string[] = []) {
  return restoreWork(await compareWork(backup.work), backup.work.tables, new Set(fromFile));
}

beforeEach(async () => {
  rememberUserId(undefined);
  await emptyBrowser();
  server = createAccountServer();
  server.user = null;
  vi.stubGlobal('fetch', vi.fn(server.respond));
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  paper = paperWith();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** A paper, a chart, a chart with unsaved changes, and a chart that was never saved. */
async function makeWork() {
  await savePaper(paper);
  await saveFigure(chart('a', 1));
  await saveFigure(chart('b', 1));
  writeDraft(chart('b', 2, { title: 'Changed' }));
  writeDraft(chart('c', 3, { title: 'Never saved' }));
}

describe('an empty browser', () => {
  it('gets back every paper, chart, unsaved change and table', async () => {
    await makeWork();
    const backup = await makeBackup();
    await emptyBrowser();
    expect(await restore(backup)).toBe('done');

    const again = await makeBackup();
    const withoutDecision = JSON.parse(JSON.stringify(backup.work).replaceAll('"isPersonalDataReviewed":true', '"isPersonalDataReviewed":false'));
    const inOrder = (charts: { id: string }[]) => [...charts].sort((x, y) => x.id.localeCompare(y.id));
    expect(again.work.papers).toEqual(backup.work.papers);
    expect(inOrder(again.work.charts)).toEqual(inOrder(withoutDecision.charts));
    expect(inOrder(again.work.drafts)).toEqual(inOrder(withoutDecision.drafts));
    expect(again.work.tables).toEqual(backup.work.tables);
    expect((await getFigureById('a'))?.dataSnapshot.rows).toEqual([[1, 1]]);
  });
});

describe('the same file again', () => {
  it('changes nothing and makes no copies', async () => {
    await makeWork();
    const backup = await makeBackup();
    await emptyBrowser();
    await restore(backup);
    const before = contentOfBrowser();
    expect(statuses(await compareWork(backup.work))).toEqual({ [paper.id]: 'same', a: 'same', b: 'same', c: 'same' });
    await restore(backup);
    expect(contentOfBrowser()).toBe(before);
  });

  it('brings back a table that this browser lost', async () => {
    await saveFigure(chart('a', 1));
    const backup = await makeBackup();
    const id = tableIdOf(table(1));
    await tableStore.write({ id, text: '{"headers":[]', owner: '', keptAt: Date.now() });
    const compared = await compareWork(backup.work);
    expect([statuses(compared), compared.lostTables]).toEqual([{ a: 'same' }, [id]]);
    expect(await restore(backup)).toBe('done');
    expect((await getFigureById('a'))?.dataSnapshot.rows).toEqual([[1, 1]]);
  });
});

describe('work that is different here', () => {
  let backup: Backup;
  beforeEach(async () => {
    await savePaper(paper);
    await saveFigure(chart('a', 1));
    backup = await makeBackup();
    await savePaper({ ...paperCopies.find(paper.id)!, title: 'New title' });
    await saveFigure(chart('a', 2));
  });

  it('stays, unless the user chooses the file', async () => {
    const before = contentOfBrowser();
    expect(statuses(await compareWork(backup.work))).toEqual({ [paper.id]: 'different', a: 'different' });
    expect(await restore(backup)).toBe('done');
    expect(contentOfBrowser()).toBe(before);
  });

  it('is replaced by the chosen version, with a later time so that open tabs show it', async () => {
    const times = [paperCopies.find(paper.id)!.updatedAt, figureCopies.find('a')!.updatedAt];
    expect(await restore(backup, [paper.id, 'a'])).toBe('done');
    expect((await getPaper(paper.id))?.title).toBe('My paper');
    expect((await getFigureById('a'))?.dataSnapshot.rows).toEqual([[1, 1]]);
    expect(paperCopies.find(paper.id)!.updatedAt > times[0]).toBe(true);
    expect(figureCopies.find('a')!.updatedAt > times[1]).toBe(true);
    // Nothing shows the replaced table any more.
    await vi.waitFor(async () => expect(await tableStore.has(tableIdOf(table(2)))).toBe(false));
  });
});

describe('unsaved changes', () => {
  it('here are never hidden or removed without a question', async () => {
    await saveFigure(chart('a', 1));
    const backup = await makeBackup();
    writeDraft(chart('a', 2, { title: 'Working on it' }));
    expect(statuses(await compareWork(backup.work))).toEqual({ a: 'different' });
    await restore(backup);
    expect(readDraft('a')?.title).toBe('Working on it');
    await restore(backup, ['a']);
    expect(listDrafts()).toEqual([]);
  });

  it('in the file do not hide a saved chart without a question', async () => {
    await saveFigure(chart('a', 1));
    writeDraft(chart('a', 2, { title: 'From the file' }));
    const backup = await makeBackup();
    localStorage.removeItem('figurism_draft_v1:a');
    const saved = figureCopies.find('a');
    await restore(backup);
    expect(readDraft('a')).toBeNull();
    await restore(backup, ['a']);
    expect(readDraft('a')?.title).toBe('From the file');
    expect(figureCopies.find('a')).toEqual(saved);
  });

  it('that were never saved in the file leave the saved chart in place', async () => {
    writeDraft(chart('a', 1, { title: 'First try' }));
    const backup = await makeBackup();
    await saveFigure(chart('a', 2));
    await restore(backup, ['a']);
    expect(figureCopies.find('a')?.tableId).toBe(tableIdOf(table(2)));
    expect(readDraft('a')?.title).toBe('First try');
  });
});

describe('nothing changes', () => {
  let backup: Backup;
  beforeEach(async () => {
    await makeWork();
    backup = await makeBackup();
    await emptyBrowser();
    await saveFigure(chart('mine', 1));
  });
  const tablesHere = async () => (await tableStore.listBefore(Date.now() + 1000)).sort();

  it.each([1, 2, 3])('when the small storage is full at write %i', async (failing) => {
    const before = [contentOfBrowser(), await tablesHere()];
    const compared = await compareWork(backup.work);
    const original = Storage.prototype.setItem;
    let writes = 0;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      if (++writes === failing) throw new DOMException('Full', 'QuotaExceededError');
      original.call(this, key, value);
    });
    expect(await restoreWork(compared, backup.work.tables, new Set())).toBe('full');
    expect([contentOfBrowser(), await tablesHere()]).toEqual(before);
  });

  it('when the large storage is full', async () => {
    const before = [contentOfBrowser(), await tablesHere()];
    const compared = await compareWork(backup.work);
    const write = tableStore.write;
    vi.spyOn(tableStore, 'write').mockImplementationOnce(write).mockRejectedValue(new Error('Full'));
    expect(await restoreWork(compared, backup.work.tables, new Set())).toBe('full');
    expect([contentOfBrowser(), await tablesHere()]).toEqual(before);
  });

  it('when another tab changed the same work while the user was choosing', async () => {
    const compared = await compareWork(backup.work);
    await saveFigure(chart('a', 2, { title: 'From another tab' }));
    expect(await restoreWork(compared, backup.work.tables, new Set())).toBe('changed');
    expect(figureCopies.read().map(({ title }) => title).sort()).toEqual(['Chart mine', 'From another tab']);
  });

  it('when a chart from the file is open in another tab', async () => {
    const query = async () => ({ held: [{ name: 'figurism-open:a' }], pending: [] });
    vi.stubGlobal('navigator', { locks: { query, request: (_: string, task: () => Promise<void>) => task() } });
    const compared = await compareWork(backup.work);
    expect(await restoreWork(compared, backup.work.tables, new Set())).toEqual({ open: ['Chart a'] });
    expect(figureCopies.read().map(({ id }) => id)).toEqual(['mine']);
  });
});

describe('accounts', () => {
  it('get no chart from a file before the user decided about personal data', async () => {
    await savePaper(paper);
    await saveFigure(chart('a', 1));
    const backup = await makeBackup();
    await emptyBrowser();
    server.user = 'ann';
    await restore(backup);
    await collectWork();
    await vi.waitFor(() => expect(server.papers.has(paper.id)).toBe(true));
    expect([server.figures.size, server.tables.size]).toEqual([0, 0]);
    expect(figureCopies.find('a')?.owner).toBe('ann');
  });

  it('do not lose hidden work to the file of another person', async () => {
    await saveFigure(chart('a', 1));
    const backup = await makeBackup();
    figureCopies.update((copy) => ({ ...copy, owner: 'ann', title: 'Work of Ann' }));
    expect(statuses(await compareWork(backup.work))).toEqual({ a: 'foreign' });
    await restore(backup, ['a']);
    expect(figureCopies.find('a')?.title).toBe('Work of Ann');
  });

  it('do not lose hidden work either when the signed-in user has the same paper or chart', async () => {
    await savePaper(paper);
    await saveFigure(chart('a', 1));
    const backup = await makeBackup();
    await emptyBrowser();
    server.user = 'ann'; // The stand-in for the server answers only Ann with papers, so she is the second person here.
    server.papers.set(paper.id, { ...paper, title: 'On the server' });
    paperCopies.write({ ...paper, title: 'Work of Bob' }, { owner: 'bob' });
    writeDraft({ ...chart('a', 2, { title: 'Draft of Bob' }), owner: 'bob' });
    expect(statuses(await compareWork(backup.work))).toEqual({ [paper.id]: 'foreign', a: 'foreign' });
    await restore(backup, [paper.id, 'a']);
    expect([paperCopies.find(paper.id)?.title, readDraft('a')?.title]).toEqual(['Work of Bob', 'Draft of Bob']);
  });

  it('get back a paper that was deleted on another computer', async () => {
    await savePaper(paper);
    const backup = await makeBackup();
    await emptyBrowser();
    server.user = 'ann';
    paperCopies.write(paper, { owner: 'ann', isUploaded: true });
    expect(await restore(backup)).toBe('done');
    expect(paperCopies.find(paper.id)?.title).toBe('My paper');
  });
});

describe('while the file is being added', () => {
  let compared: ComparedWork;
  let backup: Backup;
  const write = tableStore.write;
  /** Does something at the moment when the first table is stored. */
  const whileStoring = (act: () => void) => vi.spyOn(tableStore, 'write').mockImplementationOnce(async (stored) => { act(); await write(stored); });
  beforeEach(async () => {
    await saveFigure(chart('a', 1));
    backup = await makeBackup();
    await emptyBrowser();
    compared = await compareWork(backup.work);
  });

  it('a chart that opens in another tab stops it', async () => {
    const held: { name: string }[] = [];
    vi.stubGlobal('navigator', { locks: { query: async () => ({ held }), request: (_: string, task: () => Promise<void>) => task() } });
    whileStoring(() => held.push({ name: 'figurism-open:a' }));
    expect(await restoreWork(compared, backup.work.tables, new Set())).toEqual({ open: ['Chart a'] });
    expect([figureCopies.read(), await tableStore.has(tableIdOf(table(1)))]).toEqual([[], false]);
  });

  it('closing the window stops it', async () => {
    let isClosed = false;
    whileStoring(() => { isClosed = true; });
    expect(await restoreWork(compared, backup.work.tables, new Set(), () => isClosed)).toBe('cancelled');
    expect([figureCopies.read(), await tableStore.has(tableIdOf(table(1)))]).toEqual([[], false]);
  });
});

it('does not count a change of another tab as a part of the opened file', async () => {
  await saveFigure(chart('a', 1));
  await saveFigure(chart('b', 1));
  const backup = await makeBackup();
  await deleteFigure('b');
  const compared = await compareWork(backup.work);
  await saveFigure(chart('a', 2, { title: 'From another tab' }));
  expect(await restoreWork(compared, backup.work.tables, new Set())).toBe('done');
  recordOpened({ at: backup.createdAt, name: 'file' }, compared, new Set());
  const { figures } = await getSavedFigures();
  const items = listWork({ papers: [], charts: figures, drafts: [] }, readHistory(null), null);
  expect(items.map(({ id, isInBackup }) => [id, isInBackup]).sort()).toEqual([['a', false], ['b', true]]);
});

it('replaces a damaged list, which was empty for the app', async () => {
  await saveFigure(chart('a', 1));
  const backup = await makeBackup();
  localStorage.setItem(figureCopies.key, '[{"id":');
  expect(figureCopies.isDamaged()).toBe(true);
  expect((await collectWork()).damaged).toEqual(['charts']);
  expect(await restore(backup)).toBe('done');
  expect([figureCopies.isDamaged(), figureCopies.read().length]).toEqual([false, 1]);
});
