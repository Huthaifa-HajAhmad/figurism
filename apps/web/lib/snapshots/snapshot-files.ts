import { dayOf } from '@/lib/backup/backup-file';
import type { SnapshotFolder } from './folder';

/** How many days with a snapshot stay in the folder. */
const KEPT_DAYS = 30;

const MARK_KEY = 'figurism_snapshot_mark_v1';

/**
 * A short text in the names of all snapshots of this browser. It is beside the papers and charts in localStorage on purpose:
 * when the browser loses them, it loses the mark too, and the new snapshots cannot replace the good ones from before.
 * It also separates two computers that use the same folder.
 */
function getMark(): string {
  const known = localStorage.getItem(MARK_KEY);
  if (known) return known;
  const mark = Math.random().toString(36).slice(2, 8);
  localStorage.setItem(MARK_KEY, mark);
  return mark;
}

/** An incomplete snapshot has its own name, so that it does not replace a complete one of the same day. */
export const snapshotName = (date: Date, isIncomplete: boolean) =>
  `figurism-snapshot-${dayOf(date)}-${getMark()}${isIncomplete ? '-incomplete' : ''}.figurism`;

/** Removes the oldest snapshots of this browser. Complete and incomplete ones are counted apart. */
export async function removeOldSnapshots(folder: SnapshotFolder): Promise<void> {
  const own = new RegExp(`^figurism-snapshot-\\d{4}-\\d\\d-\\d\\d-${getMark()}(-incomplete)?\\.figurism$`);
  const names: string[] = [];
  for await (const name of folder.keys()) if (own.test(name)) names.push(name);
  const isIncomplete = (name: string) => name.includes('-incomplete');
  // The names begin with the day, so their order is the order of time.
  const newestFirst = names.sort().reverse();
  const old = [newestFirst.filter(isIncomplete), newestFirst.filter((name) => !isIncomplete(name))].flatMap((group) => group.slice(KEPT_DAYS));
  for (const name of old) await folder.removeEntry(name);
}
