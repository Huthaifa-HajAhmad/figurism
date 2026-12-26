import { draftKey, listDrafts, removeDraft, storeDraft } from '@/lib/figures/drafts';
import { figureCopies } from '@/lib/figures/local-copies';
import { keepAllTables } from '@/lib/figures/tables';
import type { ChartRecord } from '@/lib/figures/types';
import { forgetTables } from '@/lib/figures/unused-tables';
import type { Paper } from '@/lib/papers/paper';
import { paperCopies } from '@/lib/papers/storage';
import { getPageAccount, isSavingStopped } from '@/lib/storage/current-user';
import type { LocalCopy, Saved } from '@/lib/storage/local-copies';
import { listOpenWork } from '@/lib/storage/open-work';
import { timeAfter } from '@/lib/storage/synced-list';
import { writeAllOrNothing } from '@/lib/storage/write-all';
import type { Work } from './backup-file';
import { recordBackup, type BackupRecord } from './backup-history';
import { stampsHere, type Compared, type ComparedWork } from './compare-work';

/**
 * "full": the browser refused to store the work. "changed": the work here is not what the user saw any more.
 * "cancelled": the user closed the window. "open": these papers and charts are open in other tabs, which could write over them.
 * Only "done" has changed anything.
 */
export type RestoreResult = 'done' | 'full' | 'changed' | 'cancelled' | { open: string[] };

const ownerOf = <Item extends Saved>({ here }: Compared<Item>) =>
  ((here.saved ?? here.draft) as LocalCopy<Item> | undefined)?.owner ?? getPageAccount();

/** A version that replaces another one gets a later time, so that open tabs and the account take it. */
function toCopy<Item extends Saved>(item: Compared<Item>): LocalCopy<Item> {
  const { here, file } = item;
  const times = here.saved && { createdAt: here.saved.createdAt, updatedAt: timeAfter([here.saved.updatedAt, file.saved!.updatedAt]) };
  return { ...file.saved!, ...times, owner: ownerOf(item), isUploaded: undefined };
}

/** A chart from a file needs a new decision about personal data before it can go to an account. */
const withoutDecision = <Chart extends ChartRecord>(chart: Chart): Chart => ({ ...chart, tableFacts: { ...chart.tableFacts, isPersonalDataReviewed: false } });

const hasNewSaved = <Item>({ file, isSavedSame }: Compared<Item>) => Boolean(file.saved) && !isSavedSame;

/** Writes everything into the small storage, or nothing. */
function write(papers: Compared<Paper>[], charts: Compared<ChartRecord>[]): boolean {
  const saved = charts.filter(hasNewSaved);
  return writeAllOrNothing([paperCopies.key, figureCopies.key, ...charts.map(({ id }) => draftKey(id))], () =>
    (papers.length === 0 || paperCopies.writeMany(papers.map(toCopy)))
    && (saved.length === 0 || figureCopies.writeMany(saved.map((chart) => withoutDecision(toCopy(chart)))))
    && charts.every((chart) => {
      if (chart.file.draft) return storeDraft({ ...withoutDecision(chart.file.draft), owner: ownerOf(chart) });
      if (chart.here.draft) removeDraft(chart.id);
      return true;
    }));
}

const tablesOf = ({ saved, draft }: Compared<ChartRecord>['file']) => [saved, draft].flatMap((chart) => chart?.tableId ?? []);

/**
 * Adds the work of a backup to this browser. It never deletes a paper or a chart.
 * Work that is different here stays, unless its id is in "fromFile".
 */
export async function restoreWork({ papers, charts, lostTables }: ComparedWork, tables: Work['tables'], fromFile: Set<string>, isCancelled = () => false): Promise<RestoreResult> {
  const isWritten = ({ id, status }: Compared<unknown>) => status === 'new' || (status === 'different' && fromFile.has(id));
  const [newPapers, newCharts] = [papers.filter(isWritten), charts.filter(isWritten)];
  const all = [...newPapers, ...newCharts];

  /** Asked after the tables are stored, because that can take long. The writing must follow at once. */
  async function findObstacle(): Promise<RestoreResult | null> {
    const openIds = await listOpenWork();
    const open = all.filter(({ id }) => openIds.has(id)).map(({ title }) => title);
    if (open.length > 0) return { open };
    if (isCancelled()) return 'cancelled';
    const stamps = stampsHere();
    return all.some(({ id, stamp }) => stamps.get(id) !== stamp) ? 'changed' : null;
  }

  let obstacle: RestoreResult | null = null;
  const ids = new Set([...lostTables, ...newCharts.flatMap(({ file }) => tablesOf(file))]);
  const isDone = await keepAllTables([...ids].map((id) => [id, tables[id]]), async () => {
    obstacle = await findObstacle();
    return !obstacle && !isSavingStopped() && write(newPapers, newCharts);
  });
  if (!isDone) return obstacle ?? 'full';
  void forgetTables(newCharts.flatMap(({ here }) => tablesOf(here)));
  return 'done';
}

/** Remembers after opening a file which papers and charts of this browser are in it. */
export function recordOpened(file: Pick<BackupRecord, 'at' | 'name'>, { papers, charts, userId }: ComparedWork, fromFile: Set<string>): void {
  const stamps = stampsHere();
  // A saved chart that is not in the file stayed here, so the file does not hold all of this chart.
  // Another tab can have changed a chart after it was compared, and then it is not the same any more.
  const isInFile = ({ id, status, here, file, stamp }: Compared<unknown>) =>
    (status === 'new' || (status === 'same' && stamps.get(id) === stamp) || (status === 'different' && fromFile.has(id))) && !(here.saved && !file.saved);
  const ids = new Set([...papers, ...charts].filter(isInFile).map(({ id }) => id));
  const isKnown = ({ id }: { id: string }) => ids.has(id);
  const work = { papers: paperCopies.read().filter(isKnown), charts: figureCopies.read().filter(isKnown), drafts: listDrafts().filter(isKnown) };
  recordBackup({ kind: 'opened', ...file, isIncomplete: false }, work, userId);
}
