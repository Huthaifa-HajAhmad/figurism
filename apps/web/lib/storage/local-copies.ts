/** Something with an id that a user saves. The dates are ISO texts, so they can be compared as texts. */
export interface Saved {
  id: string;
  createdAt: string;
  updatedAt: string;
}

/** What this browser knows about its own copy of an item. */
export interface CopyState {
  /** The id of the account that the item belongs to. Items of guests have none. */
  owner?: string;
  /** True when the account has exactly this version. */
  isUploaded?: boolean;
}

export type LocalCopy<Item> = Item & CopyState;

/**
 * The copies of one kind of item, for example of papers, in the storage of this browser.
 * "upgrade" turns an item that an earlier version of the app stored into the form of today.
 */
export function createLocalCopies<Item extends Saved>(key: string, upgrade: (stored: LocalCopy<Item>) => LocalCopy<Item> = (stored) => stored) {
  /** Throws when the stored text is damaged. */
  function parse(): LocalCopy<Item>[] {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw).map(upgrade) : [];
  }

  function read(): LocalCopy<Item>[] {
    if (typeof window === 'undefined') return [];
    try {
      return parse();
    } catch (err) {
      console.error('Failed to read from localStorage:', err);
      return [];
    }
  }

  /** Returns false when the browser refuses to store the list, for example because its space is full. */
  function writeAll(copies: LocalCopy<Item>[]): boolean {
    if (typeof window === 'undefined') return false;
    try {
      localStorage.setItem(key, JSON.stringify(copies));
      return true;
    } catch (err) {
      console.error('Failed to save to localStorage:', err);
      return false;
    }
  }

  /** Stores items in place of their older copies. Returns false when the browser refuses. */
  function writeMany(items: LocalCopy<Item>[]): boolean {
    const ids = new Set(items.map(({ id }) => id));
    return writeAll([...items, ...read().filter(({ id }) => !ids.has(id))]);
  }

  return {
    key,
    read,
    /** True when something is stored that cannot be read any more. "read" gives an empty list then. */
    isDamaged(): boolean {
      try {
        parse();
        return false;
      } catch {
        return true;
      }
    },
    find: (id: string) => read().find((copy) => copy.id === id) ?? null,
    /** Stores one item in place of its older copy. Returns false when the browser refuses. */
    write: (item: Item, { owner, isUploaded }: CopyState) => writeMany([{ ...item, owner, isUploaded }]),
    writeMany,
    /** Changes copies in place. Their time stays, because the user changed nothing. */
    update: (change: (copy: LocalCopy<Item>) => LocalCopy<Item>) => writeAll(read().map(change)),
    remove: (isRemoved: (copy: LocalCopy<Item>) => boolean) => { writeAll(read().filter((copy) => !isRemoved(copy))); },
  };
}

export type LocalCopies<Item extends Saved> = ReturnType<typeof createLocalCopies<Item>>;
