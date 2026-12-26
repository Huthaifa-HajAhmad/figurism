import { vi } from 'vitest';
import type { SnapshotFolder } from '@/lib/snapshots/folder';
import { snapshotSettings, type SnapshotSettings } from '@/lib/snapshots/snapshot-settings';

const errorOf = (name: string) => new DOMException(name, name);

/** A stand-in for a folder on the computer. Like in a browser, a file changes only when its writing is finished. */
export function createFolder(name = 'Backups') {
  const files = new Map<string, Uint8Array>();
  /** While a file is being written, the browser refuses to remove it. */
  const locked = new Set<string>();
  const state = { files, permission: 'granted' as PermissionState, answer: 'granted' as PermissionState, isGone: false, isFull: false };
  const folder: SnapshotFolder = {
    name,
    queryPermission: async () => state.permission,
    requestPermission: async () => (state.permission = state.answer),
    getFileHandle: async (fileName) => {
      if (state.isGone) throw errorOf('NotFoundError');
      if (!files.has(fileName)) files.set(fileName, new Uint8Array());
      return {
        getFile: async () => ({ size: files.get(fileName)!.length }),
        createWritable: async () => {
          let waiting = new Uint8Array();
          locked.add(fileName);
          return {
            write: async (bytes) => {
              if (state.isFull) throw errorOf('QuotaExceededError');
              waiting = bytes;
            },
            abort: async () => { locked.delete(fileName); },
            close: async () => {
              files.set(fileName, waiting);
              locked.delete(fileName);
            },
          };
        },
      };
    },
    removeEntry: async (fileName) => {
      if (locked.has(fileName)) throw errorOf('NoModificationAllowedError');
      files.delete(fileName);
    },
    async *keys() { yield* [...files.keys()]; },
  };
  return Object.assign(state, { folder });
}

/** Keeps the settings in a variable, because the imitated storage cannot hold a folder with functions. */
export function keepSettingsInMemory() {
  let stored: SnapshotSettings | null = null;
  const listeners = new Set<() => void>();
  const change = (next: SnapshotSettings | null) => {
    stored = next;
    listeners.forEach((listener) => listener());
  };
  vi.spyOn(snapshotSettings, 'read').mockImplementation(async () => stored);
  vi.spyOn(snapshotSettings, 'replace').mockImplementation(async (next) => change(next));
  vi.spyOn(snapshotSettings, 'update').mockImplementation(async (id, changes) => { if (stored?.id === id) change({ ...stored, ...changes }); });
  vi.spyOn(snapshotSettings, 'onChange').mockImplementation((listener) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  });
}
