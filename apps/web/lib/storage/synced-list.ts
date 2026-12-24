/** Something with an id that a user saves. The dates are ISO texts, so they can be compared as texts. */
export interface Saved {
  id: string;
  createdAt: string;
  updatedAt: string;
}

/** "browser" for guests, and also when the server could not store the item of a signed-in user. */
export type SavePlace = 'account' | 'browser';

interface ListOptions {
  localKey: string;
  /** The server route, for example "/api/figures". */
  address: string;
  /** The name of one item and of the list in the answers of the server. */
  one: string;
  many: string;
  /** For the message when the browser has no space left. */
  fullMessage: string;
}

/**
 * The time of a change. It is always later than the versions before, whose time can come from the server:
 * when the clock of this computer is behind, the change would else look older and get lost.
 */
function timeAfter(versions: string[]): string {
  return new Date(Math.max(Date.now(), ...versions.map((version) => Date.parse(version) + 1))).toISOString();
}

/** One copy of each item, the newest one, with the last changed item first. */
function newestCopies<Item extends Saved>(items: Item[]): Item[] {
  const newestById = new Map<string, Item>();
  for (const item of items) {
    const known = newestById.get(item.id);
    if (!known || item.updatedAt > known.updatedAt) newestById.set(item.id, item);
  }
  return [...newestById.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/** The answer of NextAuth, the sign-in library. It is empty for guests. */
export async function isSignedIn(): Promise<boolean> {
  const res = await fetch('/api/auth/session', { cache: 'no-store' });
  return res.ok && Boolean((await res.json())?.user);
}

/** The items in the storage of this browser. */
function createLocalList<Item extends Saved>(localKey: string) {
  function read(): Item[] {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(localKey);
      return raw ? JSON.parse(raw) : [];
    } catch (err) {
      console.error('Failed to read from localStorage:', err);
      return [];
    }
  }

  /** Returns false when the browser refuses to store the list, for example because its space is full. */
  function write(items: Item[]): boolean {
    if (typeof window === 'undefined') return false;
    try {
      localStorage.setItem(localKey, JSON.stringify(items));
      return true;
    } catch (err) {
      console.error('Failed to save to localStorage:', err);
      return false;
    }
  }

  return {
    read,
    find: (id: string) => read().find((item) => item.id === id) ?? null,
    putFirst: (item: Item) => write([item, ...read().filter(({ id }) => id !== item.id)]),
    remove: (id: string) => write(read().filter((item) => item.id !== id)),
  };
}

/** The items of a signed-in user on the server. */
function createServerList<Item extends Saved>({ address, one, many }: Pick<ListOptions, 'address' | 'one' | 'many'>) {
  return {
    async read(): Promise<{ items: Item[]; isComplete: boolean }> {
      try {
        const res = await fetch(address, { cache: 'no-store' });
        if (res.ok) return { items: (await res.json())[many] ?? [], isComplete: true };
        // 401 means "not signed in", and 404 that this server has no database. Nothing is stored there then.
        return { items: [], isComplete: res.status === 401 || res.status === 404 };
      } catch {
        return { items: [], isComplete: false }; // Offline: the items in this browser are still available.
      }
    },

    async find(id: string): Promise<Item | null> {
      try {
        const res = await fetch(`${address}/${id}`, { cache: 'no-store' });
        return res.ok ? (await res.json())[one] ?? null : null;
      } catch {
        return null; // Offline: the copy in this browser is still available.
      }
    },

    /** Returns the item as the server stored it, or null when it did not store the item. */
    async send(item: Item): Promise<Item | null> {
      const res = await fetch(address, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item) });
      if (!res.ok) return null;
      const data = await res.json();
      return data.persisted ? data[one] : null;
    },

    async remove(id: string): Promise<void> {
      const res = await fetch(`${address}/${id}`, { method: 'DELETE' });
      // 401 (guest) and 404 (never synced) mean that the item exists only in this browser.
      if (!res.ok && res.status !== 401 && res.status !== 404) {
        throw new Error(`The ${one} could not be deleted from the server. Please try again.`);
      }
    },
  };
}

/** A list that is kept in this browser and, for signed-in users, also on the server. The newer copy of an item wins. */
export function createSyncedList<Item extends Saved>({ localKey, fullMessage, ...route }: ListOptions) {
  const here = createLocalList<Item>(localKey);
  const server = createServerList<Item>(route);

  return {
    /** "isComplete" is false when the server could not be asked, so a signed-in user may have more items than these. */
    async list(): Promise<{ items: Item[]; isComplete: boolean }> {
      const { items: onServer, isComplete } = await server.read();
      return { items: newestCopies([...onServer, ...here.read()]), isComplete };
    },

    /** Opens the newer copy, like the list: this browser can hold work that the server could not store. */
    async get(id: string): Promise<Item | null> {
      const onServer = await server.find(id);
      const local = here.find(id);
      if (!onServer || !local) return onServer ?? local;
      return local.updatedAt > onServer.updatedAt ? local : onServer;
    },

    /**
     * Saves in this browser at once, and then on the server when "mayLeave" allows it. Throws when neither worked.
     * A guest's items must not leave the browser.
     */
    async save(item: Item, mayLeave: () => Promise<boolean> = isSignedIn): Promise<{ item: Item; place: SavePlace }> {
      const before = here.find(item.id);
      const versions = [item.updatedAt, ...(before ? [before.updatedAt] : [])];
      const updated = { ...item, createdAt: before?.createdAt ?? item.createdAt, updatedAt: timeAfter(versions) };
      const isSavedHere = here.putFirst(updated);

      const stored = await mayLeave().then((may) => (may ? server.send(updated) : null)).catch((err) => {
        console.warn('Backend sync failed:', err);
        return null;
      });
      if (stored) {
        // The copy in this browser gets the time of the server. The clock of this computer can be wrong,
        // and an old copy would then look newer than later changes from another computer.
        // A copy that was changed while the server answered is newer and stays.
        const local = here.find(item.id);
        if (!local || local.updatedAt === updated.updatedAt) here.putFirst(stored);
        return { item: stored, place: 'account' };
      }
      if (!isSavedHere) throw new Error(fullMessage);
      return { item: updated, place: 'browser' };
    },

    async remove(id: string): Promise<void> {
      await server.remove(id);
      here.remove(id);
    },
  };
}
