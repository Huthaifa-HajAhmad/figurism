import { answerOf } from '@/lib/storage/table-store';
import type { SnapshotFolder } from './folder';

/**
 * "permission": the browser asks the user again. "folder": the folder was moved or deleted.
 * "failed": the file could not be written, for example because the disk is full.
 */
export type SnapshotProblem = 'permission' | 'folder' | 'failed';

export interface SnapshotSettings {
  /** New each time when the user chooses a folder. */
  id: string;
  folder: SnapshotFolder;
  /** The account that chose the folder, or null for a guest. Only the work of this person goes there. */
  owner: string | null;
  /** The last snapshot. "stamp" says which state of the work is in it. */
  saved?: { at: string; stamp: string; isIncomplete: boolean };
  problem?: SnapshotProblem;
}

/** Only IndexedDB can store a folder. It is a database of its own, so that open tabs with an older version of the app do not block it. */
const DATABASE = 'figurism-snapshots';
const STORE = 'settings';
const KEY = 'folder';

async function run<Result>(mode: IDBTransactionMode, step: (store: IDBObjectStore) => Promise<Result>): Promise<Result> {
  const request = indexedDB.open(DATABASE, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE);
  const database = await answerOf(request);
  try {
    return await step(database.transaction(STORE, mode).objectStore(STORE));
  } finally {
    database.close();
  }
}

const CHANNEL = 'figurism:snapshots';

function announce() {
  const channel = new BroadcastChannel(CHANNEL);
  channel.postMessage(null);
  channel.close();
}

export const snapshotSettings = {
  read: () => run('readonly', async (store) => (await answerOf<SnapshotSettings | undefined>(store.get(KEY))) ?? null),

  /** Null turns the snapshots off. */
  async replace(settings: SnapshotSettings | null): Promise<void> {
    await run('readwrite', async (store) => { await (settings ? answerOf(store.put(settings, KEY)) : answerOf(store.delete(KEY))); });
    announce();
  },

  /** Changes the settings, unless the user turned them off or chose another folder in the meantime. */
  async update(id: string, changes: Partial<Pick<SnapshotSettings, 'saved' | 'problem'>>): Promise<void> {
    await run('readwrite', async (store) => {
      const settings = await answerOf<SnapshotSettings | undefined>(store.get(KEY));
      if (settings?.id === id) await answerOf(store.put({ ...settings, ...changes }, KEY));
    });
    announce();
  },

  /** Calls the listener after each change, also in another tab. Returns a function that stops it. */
  onChange(listener: () => void): () => void {
    const channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = listener;
    return () => channel.close();
  },
};

/** The next person at this computer must not find the folder of an account that signed out. */
export async function forgetFolderOf(owner: string): Promise<void> {
  try {
    if ((await snapshotSettings.read())?.owner === owner) await snapshotSettings.replace(null);
  } catch (err) {
    console.warn('The folder for snapshots could not be forgotten:', err);
  }
}
