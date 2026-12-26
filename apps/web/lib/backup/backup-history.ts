import { z } from 'zod';
import { listDrafts } from '@/lib/figures/drafts';
import { figureCopies } from '@/lib/figures/local-copies';
import type { ChartRecord } from '@/lib/figures/types';
import type { Paper } from '@/lib/papers/paper';
import { paperCopies } from '@/lib/papers/storage';
import { getPageAccount, isSavingStopped } from '@/lib/storage/current-user';

/** The parts of the work that count here. Lists of the library fit, and so does the content of a file. */
export interface DatedWork {
  papers: Pick<Paper, 'id' | 'updatedAt'>[];
  charts: Pick<ChartRecord, 'id' | 'updatedAt'>[];
  drafts: Pick<ChartRecord, 'id' | 'updatedAt'>[];
}

const recordSchema = z.object({
  /** "opened": a file that came from somewhere else, and whose work was added here. */
  kind: z.enum(['download', 'snapshot', 'opened']),
  /** When the file was made. */
  at: z.string(),
  name: z.string(),
  isIncomplete: z.boolean(),
  papers: z.number(),
  charts: z.number(),
  drafts: z.number(),
});

const historySchema = z.object({
  /** The person whose backups these are, or null for a guest. */
  owner: z.string().nullable(),
  /** The newest first. The app cannot know whether a file still exists. */
  backups: z.array(recordSchema),
  /** The versions that are in a backup, see `versionsOf`. */
  versions: z.record(z.string(), z.string()),
  /** When the user dismissed the suggestion to make a backup. */
  dismissedAt: z.string().optional(),
});

export type BackupRecord = Omit<z.infer<typeof recordSchema>, 'papers' | 'charts' | 'drafts'>;
export type BackupHistory = z.infer<typeof historySchema>;
export type StoredBackup = BackupHistory['backups'][number];

/** It is in localStorage beside the work. When the browser loses one, it loses the other too. */
export const HISTORY_KEY = 'figurism_backup_history_v1';
/** The page hears this event after a change. Other tabs hear the "storage" event of the browser. */
export const HISTORY_CHANGED = 'figurism:backup-history';

const MOST_BACKUPS = 40;

const emptyHistory = (owner: string | null): BackupHistory => ({ owner, backups: [], versions: {} });

function parseHistory(): BackupHistory | null {
  try {
    return historySchema.safeParse(JSON.parse(localStorage.getItem(HISTORY_KEY) ?? 'null')).data ?? null;
  } catch {
    return null;
  }
}

/** The history of this person. When nobody knows who asks, it is most likely the same person as before. */
export function readHistory(userId: string | null | undefined): BackupHistory {
  const history = parseHistory();
  return history && (userId === undefined || history.owner === userId) ? history : emptyHistory(userId ?? null);
}

function writeHistory(history: BackupHistory): void {
  if (isSavingStopped()) return;
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch (err) {
    console.warn('The browser could not remember the backup:', err); // The file itself is safe.
  }
  window.dispatchEvent(new Event(HISTORY_CHANGED));
}

/** The unsaved changes of a chart have an entry of their own, because the user can discard them and keep the chart. */
const draftEntry = (id: string) => `draft:${id}`;

/** The time of each saved paper and chart, and of all unsaved changes. */
export const versionsOf = ({ papers, charts, drafts }: DatedWork): Record<string, string> => Object.fromEntries([
  ...[...papers, ...charts].map(({ id, updatedAt }) => [id, updatedAt]),
  ...drafts.map(({ id, updatedAt }) => [draftEntry(id), updatedAt]),
]);

/** True when a backup has the present version of this item, and also its unsaved changes. */
export const isBackedUp = (id: string, current: Record<string, string>, { versions }: BackupHistory) =>
  [id, draftEntry(id)].every((entry) => current[entry] === undefined || current[entry] === versions[entry]);

/** Undefined means that the server did not say who is signed in. Then the work in this browser shows whose backup it is. */
function findOwner(userId: string | null | undefined): string | null {
  if (userId !== undefined) return userId;
  const account = getPageAccount();
  if (account) return account;
  const history = parseHistory();
  if (history) return history.owner;
  return [...paperCopies.read(), ...figureCopies.read(), ...listDrafts()].find(({ owner }) => owner)?.owner ?? null;
}

/** A file can be opened twice, and a snapshot replaces the one with the same name. */
const isSameFile = (a: BackupRecord, b: BackupRecord) => a.kind === b.kind && a.name === b.name && (a.kind === 'snapshot' || a.at === b.at);

/** Remembers a file and the work that is in it. */
export function recordBackup(record: BackupRecord, work: DatedWork, userId: string | null | undefined): void {
  const history = readHistory(findOwner(userId));
  const { papers, charts, drafts } = work;
  const stored = { ...record, papers: papers.length, charts: charts.length, drafts: drafts.length };
  const others = history.backups.filter((other) => !isSameFile(other, record));
  writeHistory({
    owner: history.owner,
    backups: [stored, ...others].sort((a, b) => b.at.localeCompare(a.at)).slice(0, MOST_BACKUPS),
    versions: { ...history.versions, ...versionsOf(work) },
    // Opening an old file makes no new backup, so it does not bring the suggestion back.
    dismissedAt: record.kind === 'opened' ? history.dismissedAt : undefined,
  });
}

export function dismissSuggestion(userId: string | null | undefined, now: Date): void {
  writeHistory({ ...readHistory(findOwner(userId)), dismissedAt: now.toISOString() });
}

/** The next person at this computer must not see the backups of an account that signed out. */
export function forgetHistoryOf(owner: string): void {
  if (parseHistory()?.owner === owner) localStorage.removeItem(HISTORY_KEY);
}
