import { gunzipSync, strFromU8 } from 'fflate';
import { beforeEach, expect, it, vi } from 'vitest';
import { writeDraft } from '@/lib/figures/drafts';
import { saveFigure } from '@/lib/figures/storage';
import { checksumOf, tableIdOf, writeTableText } from '@/lib/figures/table-content';
import { dropTable } from '@/lib/figures/tables';
import type { SavedFigure } from '@/lib/figures/types';
import { savePaper } from '@/lib/papers/storage';
import { rememberUserId } from '@/lib/storage/current-user';
import { tableStore } from '@/lib/storage/table-store';
import { createAccountServer, type AccountServer } from '@/test/account-server';
import { paperWith, savedChart, storeInBrowser } from '@/test/papers';
import { backupFileName, writeBackupFile } from '../backup-file';
import { collectWork } from '../collect-work';

const table = (value: number) => ({ headers: ['dose', 'effect'], rows: [[1, value]], isPersonalDataReviewed: true });
const chart = (id: string, value = 1, changes: Partial<SavedFigure> = {}) => savedChart(id, { dataSnapshot: table(value), ...changes });
const contentOf = (file: Uint8Array) => JSON.parse(strFromU8(gunzipSync(file)));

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

it('holds papers, charts, unsaved changes and each table once', async () => {
  const paper = paperWith();
  await savePaper(paper);
  await saveFigure(chart('a', 1));
  await saveFigure(chart('b', 1));
  writeDraft(chart('b', 2, { title: 'Not saved yet' }));

  const { work, missing, isComplete } = await collectWork();
  const content = contentOf(await writeBackupFile(work, new Date('2026-12-26T10:00:00Z')));

  expect([missing, isComplete]).toEqual([[], true]);
  expect(content).toMatchObject({ app: 'figurism', version: 1, createdAt: '2026-12-26T10:00:00.000Z' });
  expect(content.papers).toMatchObject([{ id: paper.id, title: 'My paper' }]);
  expect(content.charts.map(({ id }: SavedFigure) => id).sort()).toEqual(['a', 'b']);
  expect(content.drafts).toMatchObject([{ id: 'b', title: 'Not saved yet' }]);
  expect(Object.keys(content.tables).sort()).toEqual([1, 2].map((value) => tableIdOf(table(value))).sort());
});

it('keeps every table so that its checksum can prove it later', async () => {
  await saveFigure(chart('a', 1));
  const { tables } = contentOf(await writeBackupFile((await collectWork()).work, new Date()));
  for (const [id, content] of Object.entries(tables)) expect(checksumOf(writeTableText(content as never))).toBe(id);
  expect(Object.keys(tables)).toHaveLength(1);
});

it('reads charts of an earlier version, which hold their table themselves', async () => {
  storeInBrowser([], [chart('old', 1)]);
  const { work } = await collectWork();
  expect(work.charts).toMatchObject([{ id: 'old', tableId: tableIdOf(table(1)) }]);
  expect(work.tables[tableIdOf(table(1))].rows).toEqual([[1, 1]]);
});

it('names the charts whose table cannot be read, and leaves them out', async () => {
  await saveFigure(chart('a', 1));
  await saveFigure(chart('b', 2, { title: 'Lost table' }));
  await dropTable(tableIdOf(table(2)));
  const { work, missing } = await collectWork();
  expect(missing).toEqual(['Lost table']);
  expect(work.charts.map(({ id }) => id)).toEqual(['a']);
});

it('names a chart once when it also has unsaved changes, and gives a chart without a title a name', async () => {
  for (const [id, title] of [['a', 'Lost table'], ['b', ' ']]) {
    await saveFigure(chart(id, 2, { title }));
    writeDraft(chart(id, 2, { title }), true);
  }
  await dropTable(tableIdOf(table(2)));
  expect((await collectWork()).missing.sort()).toEqual(['Lost table', 'Untitled chart']);
});

it('treats a damaged table as missing, because the backup could not be opened with it', async () => {
  await saveFigure(chart('a', 1));
  const id = tableIdOf(table(1));
  await dropTable(id);
  await tableStore.write({ id, text: '{"headers":["dose"],"rows":[]}', owner: '', keptAt: Date.now() });
  const { work, missing } = await collectWork();
  expect([missing, work.charts, work.tables]).toEqual([['Chart a'], [], {}]);
});

it('says nothing about the account, and leaves out the work of other accounts', async () => {
  server.user = 'other-person';
  await saveFigure(chart('theirs', 2));
  rememberUserId(undefined);
  server.user = 'ana-account';
  await saveFigure(chart('mine', 1));
  await savePaper(paperWith());
  writeDraft(chart('mine', 1, { title: 'Changed' }));

  const text = JSON.stringify(contentOf(await writeBackupFile((await collectWork()).work, new Date())));
  expect(text).toContain('"mine"');
  expect(text).not.toMatch(/theirs|other-person|ana-account|owner|isUploaded/);
});

it('says when the server did not answer, because an account can hold more work', async () => {
  await saveFigure(chart('a', 1));
  vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('Offline'); }));
  const { work, isComplete } = await collectWork();
  expect([work.charts.length, isComplete]).toEqual([1, false]);
});

it('has the day in its name', () => {
  expect(backupFileName(new Date(2026, 0, 5, 23, 30))).toBe('figurism-backup-2026-01-05.figurism');
});
