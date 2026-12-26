import { writeBackupFile } from '@/lib/backup/backup-file';
import { recordBackup } from '@/lib/backup/backup-history';
import { collectWork, type CollectedWork } from '@/lib/backup/collect-work';
import { stampsHere } from '@/lib/backup/compare-work';
import { checksumOf } from '@/lib/figures/table-content';
import { getUserId, isSavingStopped } from '@/lib/storage/current-user';
import { writeFile, type SnapshotFolder } from './folder';
import { removeOldSnapshots, snapshotName } from './snapshot-files';
import { snapshotSettings, type SnapshotProblem, type SnapshotSettings } from './snapshot-settings';

/** While the user works, a snapshot is made at most this often. In milliseconds. */
const PAUSE = 5 * 60 * 1000;
/** After this time, an incomplete snapshot is tried again. */
const LONG_PAUSE = 60 * 60 * 1000;

/** One short text for the state of all work in this browser. It changes with every saved change. */
const stampOfWork = () => checksumOf([...stampsHere()].sort().join('\n'));

const PROBLEMS: Record<string, SnapshotProblem> = { NotAllowedError: 'permission', NotFoundError: 'folder' };

/** Only one tab writes at a time. Another one skips its turn, because the next look for changes comes soon. */
async function runAlone(task: () => Promise<void>, isWaiting: boolean): Promise<void> {
  if (!navigator.locks) return task();
  await navigator.locks.request('figurism-snapshots', { ifAvailable: !isWaiting }, async (lock) => { if (lock) await task(); });
}

function isIncomplete({ missing, damaged, isComplete }: CollectedWork, { owner }: SnapshotSettings): boolean {
  // The server holds nothing of a guest, so its answer does not matter then.
  return missing.length + damaged.length > 0 || (owner !== null && !isComplete);
}

/** Writes the snapshot of today. */
async function write(settings: SnapshotSettings): Promise<void> {
  // Read before the work: what changes in the meantime is saved the next time.
  const stamp = stampOfWork();
  const collected = await collectWork();
  const { papers, charts, drafts } = collected.work;
  // Another person can have signed in. And an empty browser has nothing worth keeping.
  if (collected.userId !== settings.owner || papers.length + charts.length + drafts.length === 0) return;
  const now = new Date(Date.now());
  const bytes = await writeBackupFile(collected.work, now);
  // The user can have signed out, turned it off or chosen another folder in the meantime.
  if (isSavingStopped() || (await snapshotSettings.read())?.id !== settings.id) return;
  const saved = { at: now.toISOString(), stamp, isIncomplete: isIncomplete(collected, settings) };
  const name = snapshotName(now, saved.isIncomplete);
  await writeFile(settings.folder, name, bytes);
  recordBackup({ kind: 'snapshot', at: saved.at, name, isIncomplete: saved.isIncomplete }, collected.work, settings.owner);
  await snapshotSettings.update(settings.id, { saved, problem: undefined });
  await removeOldSnapshots(settings.folder).catch((err) => console.warn('Old snapshots could not be removed:', err));
}

/** The last attempt of this page, and the state of the work at that time. What did not work then is not repeated at once. */
let lastTry = { at: 0, stamp: '' };

interface SaveOptions {
  isLeaving?: boolean;
  /** The user asked for it with a click. */
  isAsked?: boolean;
}

/** Whether it is time for a snapshot. */
function isDue({ saved, problem, owner }: SnapshotSettings, { isLeaving, isAsked }: SaveOptions): boolean {
  if (isAsked) return true;
  // Without the folder, only the user can help. And a guest without work has nothing to save.
  if (problem === 'folder' || (owner === null && stampsHere().size === 0)) return false;
  const stamp = stampOfWork();
  const waited = Date.now() - Math.max(lastTry.at, saved ? Date.parse(saved.at) : 0);
  // What was missing can be there again, although nothing else changed.
  if (problem === undefined && saved?.stamp === stamp) return saved.isIncomplete && waited >= LONG_PAUSE;
  return waited >= PAUSE || Boolean(isLeaving && stamp !== lastTry.stamp);
}

const report = async ({ id, problem: before }: SnapshotSettings, problem: SnapshotProblem | undefined) => {
  if (problem !== before) await snapshotSettings.update(id, { problem });
};

const problemOf = (err: unknown): SnapshotProblem => PROBLEMS[(err as Error).name] ?? 'failed';

async function saveIfNeeded(options: SaveOptions): Promise<void> {
  let settings = await snapshotSettings.read();
  if (!settings || isSavingStopped()) return;
  try {
    // Asked each time, so that the user hears about it before the next change.
    if ((await settings.folder.queryPermission({ mode: 'readwrite' })) !== 'granted') return await report(settings, 'permission');
    if (settings.problem === 'permission') {
      await report(settings, undefined);
      settings = { ...settings, problem: undefined };
    }
    if (!isDue(settings, options)) return;
    lastTry = { at: Date.now(), stamp: stampOfWork() };
    // Undefined means that the server did not say who is signed in. Then nobody knows whose work this is.
    if ((await getUserId()) === settings.owner) await write(settings);
  } catch (err) {
    console.warn('The snapshot could not be saved:', err);
    await report(settings, problemOf(err));
  }
}

/** Saves a snapshot when the work has changed. "isLeaving" is for a page that is hidden now and may close: then it does not wait for the pause. */
export const saveSnapshot = (options: Pick<SaveOptions, 'isLeaving'> = {}): Promise<void> => runAlone(() => saveIfNeeded(options), false);

const saveNow = () => runAlone(() => saveIfNeeded({ isAsked: true }), true);

/** Uses this folder from now on, and saves the first snapshot at once. */
export async function turnOnSnapshots(folder: SnapshotFolder): Promise<void> {
  const owner = await getUserId();
  if (owner === undefined) throw new Error('Nobody knows who is signed in.');
  await snapshotSettings.replace({ id: crypto.randomUUID(), folder, owner });
  await saveNow();
}

/** The snapshots in the folder stay. */
export const turnOffSnapshots = () => snapshotSettings.replace(null);

/**
 * Tries again after a problem. Call it directly after a click with the settings that the page shows:
 * the browser asks the user only for a short time after a click, so nothing may come before that question.
 */
export async function continueSnapshots(settings: SnapshotSettings): Promise<void> {
  try {
    if ((await settings.folder.requestPermission({ mode: 'readwrite' })) !== 'granted') return await report(settings, 'permission');
  } catch (err) {
    console.warn('The browser could not ask for the folder:', err);
    return report(settings, problemOf(err));
  }
  await saveNow();
}
