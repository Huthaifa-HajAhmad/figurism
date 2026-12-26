import { figureCopies } from '@/lib/figures/local-copies';
import type { ChartRecord } from '@/lib/figures/types';
import { chartAddress, figureAddress, paperName, type Paper } from '@/lib/papers/paper';
import { paperCopies } from '@/lib/papers/storage';
import type { LocalCopy } from '@/lib/storage/local-copies';
import { isBackedUp, versionsOf, type BackupHistory } from './backup-history';

export interface LibraryWork {
  papers: Paper[];
  charts: ChartRecord[];
  /** Unsaved changes. A draft can have the id of a saved chart. */
  drafts: ChartRecord[];
}

/** "browser" means that this browser has the only version that the app knows of. */
export type WorkState = 'unsaved' | 'browser' | 'backup' | 'account';

export interface WorkItem {
  id: string;
  kind: 'paper' | 'chart';
  title: string;
  address: string;
  changedAt: string;
  status: WorkState;
  /** True when exactly this version is in a backup, also when it has unsaved changes. */
  isInBackup: boolean;
}

const ORDER: WorkState[] = ['unsaved', 'browser', 'backup', 'account'];

/** The versions that wait in this browser, because the account does not have them. */
const waitingVersions = () => new Set(([...paperCopies.read(), ...figureCopies.read()] as LocalCopy<Paper | ChartRecord>[])
  .filter(({ isUploaded }) => !isUploaded).map(({ id, updatedAt }) => id + updatedAt));

/** Says for each paper and chart where it is saved. What is not saved comes first. */
export function listWork(work: LibraryWork, history: BackupHistory, userId: string | null | undefined): WorkItem[] {
  const current = versionsOf(work);
  const waiting = waitingVersions();
  const drafts = new Set(work.drafts.map(({ id }) => id));
  const describe = (item: Paper | ChartRecord, about: Pick<WorkItem, 'kind' | 'title' | 'address'>): WorkItem => {
    const isInBackup = isBackedUp(item.id, current, history);
    const isInAccount = Boolean(userId) && !waiting.has(item.id + item.updatedAt);
    const status = drafts.has(item.id) ? 'unsaved' : isInAccount ? 'account' : isInBackup ? 'backup' : 'browser';
    return { id: item.id, ...about, changedAt: item.updatedAt, status, isInBackup };
  };
  const charts = [...work.drafts, ...work.charts.filter(({ id }) => !drafts.has(id))];
  return [
    ...work.papers.map((paper) => describe(paper, { kind: 'paper', title: paperName(paper), address: figureAddress(paper, paper.figures[0]) })),
    ...charts.map((chart) => describe(chart, { kind: 'chart', title: chart.title.trim() || 'Untitled chart', address: chartAddress(chart.id) })),
  ].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || b.changedAt.localeCompare(a.changedAt));
}

const DAY = 24 * 60 * 60 * 1000;
const MUCH_WORK = 5;
const QUIET_DAYS = 7;

export interface BackupSuggestion {
  /** How many papers and charts are in no backup in their present version. */
  count: number;
  lastBackup: string | null;
}

/** Suggests a backup when much work is in none, or when some of it has waited for a day. */
export function suggestBackup(items: WorkItem[], { backups, dismissedAt }: BackupHistory, now: number): BackupSuggestion | null {
  if (dismissedAt && now - Date.parse(dismissedAt) < QUIET_DAYS * DAY) return null;
  const open = items.filter(({ status, isInBackup }) => status !== 'account' && !isInBackup);
  const hasWaited = open.some(({ changedAt }) => now - Date.parse(changedAt) >= DAY);
  if (open.length < MUCH_WORK && !hasWaited) return null;
  return { count: open.length, lastBackup: backups[0]?.at ?? null };
}
