import { beforeEach, describe, expect, it } from 'vitest';
import { forgetAccount } from '@/lib/figures/account-work';
import { figureCopies } from '@/lib/figures/local-copies';
import { splitFigure } from '@/lib/figures/table-content';
import type { ChartRecord } from '@/lib/figures/types';
import { rememberUserId, stopSaving } from '@/lib/storage/current-user';
import { paperWith, savedChart } from '@/test/papers';
import { dismissSuggestion, readHistory, recordBackup, type BackupRecord } from '../backup-history';
import { listWork, suggestBackup, type LibraryWork } from '../work-status';

const HOUR = 60 * 60 * 1000;
const NOW = Date.parse('2026-12-26T12:00:00.000Z');
const at = (hoursAgo: number) => new Date(NOW - hoursAgo * HOUR).toISOString();
const chart = (id: string, hoursAgo = 1): ChartRecord => splitFigure(savedChart(id, { updatedAt: at(hoursAgo) }));
const work = (changes: Partial<LibraryWork> = {}): LibraryWork => ({ papers: [], charts: [], drafts: [], ...changes });
const record = (content: LibraryWork, changes: Partial<BackupRecord> = {}, owner: string | null = null) =>
  recordBackup({ kind: 'download', at: at(0), name: 'one.figurism', isIncomplete: false, ...changes }, content, owner);
const statuses = (content: LibraryWork, userId: string | null = null) =>
  listWork(content, readHistory(userId), userId).map(({ id, status, isInBackup }) => [id, status, isInBackup]);

beforeEach(() => {
  localStorage.clear();
  rememberUserId(undefined);
});

describe('the status of each paper and chart', () => {
  it('says what is not saved, only here, or in a backup, in this order', () => {
    const paper = { ...paperWith(), id: 'paper', updatedAt: at(9) };
    const before = work({ papers: [paper], charts: [chart('a', 5), chart('b', 4)] });
    record(before);
    const now = work({ ...before, charts: [chart('a', 5), chart('b', 1), chart('c', 2)], drafts: [chart('a', 0), chart('new', 3)] });
    expect(statuses(now)).toEqual([
      ['a', 'unsaved', false], ['new', 'unsaved', false], ['b', 'browser', false], ['c', 'browser', false], ['paper', 'backup', true],
    ]);
  });

  it('knows that unsaved changes can be in a backup too', () => {
    const content = work({ drafts: [chart('a')] });
    record(content);
    expect(statuses(content)).toEqual([['a', 'unsaved', true]]);
  });

  it('still knows the saved version after unsaved changes were discarded', () => {
    record(work({ charts: [chart('a', 5)], drafts: [chart('a', 1)] }));
    expect(statuses(work({ charts: [chart('a', 5)] }))).toEqual([['a', 'backup', true]]);
    expect(statuses(work({ charts: [chart('a', 5)], drafts: [chart('a', 0)] }))).toEqual([['a', 'unsaved', false]]);
  });

  it('says what the account has', () => {
    const uploaded = { ...chart('a'), owner: 'ann', isUploaded: true };
    const waiting = { ...chart('b'), owner: 'ann' };
    figureCopies.writeMany([uploaded, waiting]);
    const onlyOnServer = chart('c');
    expect(statuses(work({ charts: [uploaded, waiting, onlyOnServer] }), 'ann').sort()).toEqual([['a', 'account', false], ['b', 'browser', false], ['c', 'account', false]]);
  });
});

describe('the history', () => {
  it('keeps one entry for each file, the newest first', () => {
    record(work({ charts: [chart('a')] }), { kind: 'snapshot', name: 'day-1', at: at(30) });
    record(work({ charts: [chart('a')] }), { kind: 'snapshot', name: 'day-2', at: at(6) });
    record(work({ charts: [chart('a'), chart('b')] }), { kind: 'snapshot', name: 'day-2', at: at(1) });
    expect(readHistory(null).backups).toMatchObject([{ name: 'day-2', at: at(1), charts: 2, papers: 0, drafts: 0 }, { name: 'day-1' }]);
  });

  it('belongs to one person, and ends when that person signs out', async () => {
    record(work({ charts: [chart('a')] }), {}, 'ann');
    expect(readHistory(null).backups).toEqual([]);
    expect(readHistory('ann').backups).toHaveLength(1);
    expect(readHistory(undefined).backups).toHaveLength(1);
    await forgetAccount('ann');
    expect(readHistory('ann').backups).toEqual([]);
    rememberUserId(undefined);
  });

  it('stays with its person when the server does not say who is signed in', async () => {
    record(work({ charts: [chart('a')] }), {}, 'ann');
    dismissSuggestion(undefined, new Date(NOW));
    recordBackup({ kind: 'download', at: at(0), name: 'two.figurism', isIncomplete: false }, work({ charts: [chart('b')] }), undefined);
    expect(readHistory('ann').backups).toHaveLength(2);
    localStorage.clear();
    figureCopies.writeMany([{ ...chart('a'), owner: 'ann' }]);
    recordBackup({ kind: 'download', at: at(0), name: 'three.figurism', isIncomplete: false }, work({ charts: [chart('a')] }), undefined);
    expect(readHistory('ann').backups).toHaveLength(1);
  });

  it('is not written any more after signing out', () => {
    stopSaving();
    record(work({ charts: [chart('a')] }), {}, 'ann');
    expect(localStorage.getItem('figurism_backup_history_v1')).toBeNull();
  });

  it('is in the order of time, and holds a file only once that was opened twice', () => {
    const content = work({ charts: [chart('a')] });
    record(content, { at: at(1), name: 'new' });
    for (const _ of [1, 2]) record(content, { kind: 'opened', at: at(99), name: 'old' });
    expect(readHistory(null).backups.map(({ name }) => name)).toEqual(['new', 'old']);
  });

  it('starts again when the stored text is damaged', () => {
    localStorage.setItem('figurism_backup_history_v1', '{"backups":');
    expect(readHistory(null)).toMatchObject({ backups: [], versions: {} });
  });
});

describe('the suggestion', () => {
  const suggest = (content: LibraryWork, now = NOW) => suggestBackup(listWork(content, readHistory(null), null), readHistory(null), now);
  const charts = (count: number, hoursAgo: number) => Array.from({ length: count }, (_, index) => chart(`c${index}`, hoursAgo));

  it('stays silent about a little new work, and when everything is in a backup', () => {
    expect(suggest(work())).toBeNull();
    expect(suggest(work({ charts: charts(4, 1) }))).toBeNull();
    record(work({ charts: charts(9, 50) }));
    expect(suggest(work({ charts: charts(9, 50) }))).toBeNull();
  });

  it('counts what is in no backup, when there is much of it or when it waits for a day', () => {
    expect(suggest(work({ charts: charts(5, 1) }))).toEqual({ count: 5, lastBackup: null });
    expect(suggest(work({ charts: charts(1, 25) }))).toEqual({ count: 1, lastBackup: null });
  });

  it('names the last backup', () => {
    record(work({ charts: charts(5, 50) }), { at: at(40) });
    expect(suggest(work({ charts: [...charts(4, 50), chart('c4', 30)] }))).toEqual({ count: 1, lastBackup: at(40) });
  });

  it('comes back a week after the user dismissed it', () => {
    const content = work({ charts: charts(5, 1) });
    dismissSuggestion(null, new Date(NOW));
    expect(suggest(content)).toBeNull();
    record(work(), { kind: 'opened', at: at(99) });
    expect(suggest(content)).toBeNull();
    expect(suggest(content, NOW + 8 * 24 * HOUR)).not.toBeNull();
  });
});
