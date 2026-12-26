/** A table in IndexedDB, the large storage of a browser. localStorage holds only about 5 million characters. */
export interface StoredTable {
  id: string;
  text: string;
  /** The account that used the table first, or "" for a guest. */
  owner: string;
  /** In milliseconds. */
  keptAt: number;
}

const DATABASE = 'figurism';
const TABLES = 'tables';

export const answerOf = <Result>(request: IDBRequest<Result>) =>
  new Promise<Result>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

function openDatabase(): Promise<IDBDatabase> {
  const request = indexedDB.open(DATABASE, 1);
  request.onupgradeneeded = () => {
    const tables = request.result.createObjectStore(TABLES, { keyPath: 'id' });
    tables.createIndex('owner', 'owner');
    tables.createIndex('keptAt', 'keptAt');
  };
  return answerOf(request);
}

let database: Promise<IDBDatabase> | null = null;

function getDatabase(): Promise<IDBDatabase> {
  database ??= openDatabase().then((opened) => {
    // The browser can close it, for example when the user clears the data of the page.
    opened.onclose = () => { database = null; };
    return opened;
  });
  // A failed attempt is not remembered.
  database.catch(() => { database = null; });
  return database;
}

/** Runs one step and waits until the browser has really written it. */
async function run<Result>(mode: IDBTransactionMode, step: (tables: IDBObjectStore) => IDBRequest<Result>): Promise<Result> {
  const transaction = (await getDatabase()).transaction(TABLES, mode);
  const isDone = new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
  const [result] = await Promise.all([answerOf(step(transaction.objectStore(TABLES))), isDone]);
  return result;
}

/** All of these fail when the browser refuses, for example because its disk is full. */
export const tableStore = {
  has: async (id: string) => (await run('readonly', (tables) => tables.count(id))) > 0,
  read: async (id: string) => (await run<StoredTable | undefined>('readonly', (tables) => tables.get(id)))?.text ?? null,
  write: async (table: StoredTable) => { await run('readwrite', (tables) => tables.put(table)); },
  remove: async (id: string) => { await run('readwrite', (tables) => tables.delete(id)); },
  listOf: (owner: string) => run('readonly', (tables) => tables.index('owner').getAllKeys(owner)) as Promise<string[]>,
  listBefore: (time: number) => run('readonly', (tables) => tables.index('keptAt').getAllKeys(IDBKeyRange.upperBound(time))) as Promise<string[]>,
};
