/** The parts of the browser's folder object that the app uses. TypeScript does not know all of them, because only some browsers have them. */
export interface SnapshotFolder {
  readonly name: string;
  queryPermission(options: { mode: 'readwrite' }): Promise<PermissionState>;
  /** Works only directly after a click. */
  requestPermission(options: { mode: 'readwrite' }): Promise<PermissionState>;
  getFileHandle(name: string, options: { create: boolean }): Promise<{
    getFile(): Promise<{ size: number }>;
    createWritable(): Promise<{ write(bytes: Uint8Array<ArrayBuffer>): Promise<void>; close(): Promise<void>; abort(): Promise<void> }>;
  }>;
  removeEntry(name: string): Promise<void>;
  keys(): AsyncIterable<string>;
}

type FolderPicker = (options: { id: string; mode: 'readwrite'; startIn: string }) => Promise<SnapshotFolder>;

const getPicker = () => (globalThis as { showDirectoryPicker?: FolderPicker }).showDirectoryPicker;

/** Chrome, Edge and similar browsers on a computer can write into a folder. Firefox and Safari cannot. */
export const canUseFolders = () => typeof getPicker() === 'function';

/** Null when the user closes the window without a choice. */
export async function chooseFolder(): Promise<SnapshotFolder | null> {
  try {
    return await getPicker()!({ id: 'figurism-snapshots', mode: 'readwrite', startIn: 'documents' });
  } catch (err) {
    if ((err as Error).name === 'AbortError') return null;
    throw err;
  }
}

/**
 * Writes a file. The browser writes into a hidden copy first, and replaces the file only in "close".
 * So a full disk or a closed page leaves the file from before as it was.
 */
export async function writeFile(folder: SnapshotFolder, name: string, bytes: Uint8Array<ArrayBuffer>): Promise<void> {
  const handle = await folder.getFileHandle(name, { create: true });
  let writer: Awaited<ReturnType<typeof handle.createWritable>> | undefined;
  try {
    writer = await handle.createWritable();
    await writer.write(bytes);
    await writer.close();
    if ((await handle.getFile()).size !== bytes.length) throw new Error('The file in the folder is not complete.');
  } catch (err) {
    // Ends the writing, because the browser does not remove a file that is still being written.
    await writer?.abort().catch(() => {});
    // A new file is empty until it is written.
    if (await handle.getFile().then(({ size }) => size === 0, () => false)) await folder.removeEntry(name).catch(() => {});
    throw err;
  }
}
