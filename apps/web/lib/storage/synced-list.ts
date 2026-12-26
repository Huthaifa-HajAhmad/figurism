import { getPageAccount, getUserId, isSavingStopped, isShownTo } from './current-user';
import type { LocalCopies, LocalCopy, Saved } from './local-copies';
import { createServerList, type ServerItems, type ServerRoute } from './server-list';

/**
 * "browser" is for guests, and also when the server could not store the item of a signed-in user.
 * "needs-review" is only in this browser too: the user must first decide about the personal data that was found.
 * "too-large" is only in this browser because the server refuses items of this size.
 */
export type SavePlace = 'account' | 'browser' | 'needs-review' | 'too-large';

interface ListOptions<Item extends Saved> extends ServerRoute<Item> {
  copies: LocalCopies<Item>;
  /** True while the item must not leave the browser. */
  needsReview?: (item: Item) => boolean;
  /** For the message when the browser has no space left. */
  fullMessage: string;
}

/**
 * The time of a change. It is always later than the version that was changed, also when that one comes from a computer
 * whose clock is ahead. The server keeps this time and never writes its own, so the later time is always the later change:
 * an upload that takes long does not make an old version look new.
 */
export function timeAfter(versions: string[]): string {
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

/**
 * Runs the tasks of one item one after the other, so that an older version cannot reach the server after a newer one.
 * Every item has its own queue: when the server does not answer for one, the others do not wait.
 */
function createQueues() {
  const last = new Map<string, Promise<unknown>>();
  return <Result>(id: string, task: () => Promise<Result>): Promise<Result> => {
    const next = (last.get(id) ?? Promise.resolve()).then(task);
    last.set(id, next.catch(() => {}));
    return next;
  };
}

type Server<Item extends Saved> = ReturnType<typeof createServerList<Item>>;

function createReader<Item extends Saved>(copies: LocalCopies<Item>, server: Server<Item>, sendWaiting: (userId: string) => Promise<void>) {
  /** The copy in this browser, if this user may see it. */
  async function getOwnCopy(id: string): Promise<LocalCopy<Item> | null> {
    const copy = copies.find(id);
    if (!copy) return null;
    const userId = copy.owner === undefined ? undefined : await getUserId();
    return isShownTo(copy, userId) ? copy : null;
  }

  return {
    /** Lists the items of the server and of this browser. When both have an item, the newer copy wins. */
    async list(): Promise<ServerItems<Item>> {
      // Read before the server is asked: what is uploaded while the answer is on its way is not in that answer.
      const uploaded = new Set(copies.read().filter(({ isUploaded }) => isUploaded).map(({ id }) => id));
      const { items, isComplete, userId = await getUserId() } = await server.read();
      if (userId && isComplete) void sendWaiting(userId);
      const known = new Set(items.map(({ id }) => id));
      // The account had this version and does not have it any more: the item was deleted on another computer.
      if (userId && isComplete) copies.remove(({ id, owner, isUploaded }) => owner === userId && Boolean(isUploaded) && uploaded.has(id) && !known.has(id));
      return { items: newestCopies([...items, ...copies.read().filter((copy) => isShownTo(copy, userId))]), isComplete, userId };
    },

    /** Opens the newer copy, like the list: this browser can hold work that the server could not store. */
    async get(id: string): Promise<Item | null> {
      const [onServer, local] = await Promise.all([server.find(id), getOwnCopy(id)]);
      if (local?.isUploaded && onServer === null) return null; // Deleted on another computer.
      if (!onServer || !local) return onServer ?? local;
      return local.updatedAt > onServer.updatedAt ? local : onServer;
    },
  };
}

/** The user signed out or deleted the item while it was being saved, so nothing may write it again. */
export class ForgottenError extends Error {
  constructor() {
    super('This was removed from this browser before it was saved.');
  }
}

function createWriter<Item extends Saved>({ copies, needsReview, fullMessage }: ListOptions<Item>, server: Server<Item>) {
  const inOrder = createQueues();

  /** Keeps what the server answered: its version of the item, or the reason why the item is only in this browser. */
  function keep(item: Item, answer: Item | Exclude<SavePlace, 'account'>, owner: string | undefined, isSavedHere: boolean): { item: Item; place: SavePlace } {
    const isUploaded = typeof answer === 'object';
    const stored = isUploaded ? answer : item;
    // The answer can be a newer version from another computer, which the server kept. A copy that was changed here
    // in the meantime is newer than both and stays.
    const local = copies.find(item.id);
    const isInBrowser = local && local.updatedAt > item.updatedAt && local.updatedAt > stored.updatedAt ? true : copies.write(stored, { owner, isUploaded });
    // An old copy that stayed there could hide the version in the account.
    if (!isInBrowser && isUploaded) copies.remove(({ id }) => id === item.id);
    if (!isInBrowser && !isUploaded && !isSavedHere) throw new Error(fullMessage);
    return { item: stored, place: isUploaded ? 'account' : answer };
  }

  /** Sends an item that is already in this browser. */
  async function upload(item: Item, ownerBefore: string | undefined, isSavedHere: boolean): Promise<{ item: Item; place: SavePlace }> {
    // Signing out removes the copies of the account. A save that is still running must not write one again.
    const isForgotten = () => isSavingStopped() || (isSavedHere && !copies.find(item.id));
    // The data of a guest must not leave the browser, and neither must personal data that the user has not decided about.
    const userId = await getUserId();
    if (isForgotten()) throw new ForgottenError();
    // Another person can be signed in by now, in another tab. The work must not go to that account.
    const isOfOther = Boolean(ownerBefore && ownerBefore !== userId);
    const answer = !userId || isOfOther ? 'browser' : needsReview?.(item) ? 'needs-review' : await server.send(item, ownerBefore ?? userId);
    const isUploaded = typeof answer === 'object';
    if (isForgotten()) return isUploaded ? { item: answer, place: 'account' } : { item, place: answer };
    // When the session has ended, the item still belongs to its account and not to the next guest.
    return keep(item, answer, (isUploaded ? userId : ownerBefore ?? userId) ?? undefined, isSavedHere);
  }

  return {
    /** Tries again what the server did not get, for example because the computer was offline. */
    async sendWaiting(userId: string): Promise<void> {
      const isWaiting = ({ owner, isUploaded }: LocalCopy<Item>) => owner === userId && !isUploaded;
      await Promise.all(copies.read().filter(isWaiting).map(({ id }) => inOrder(id, async () => {
        const copy = copies.find(id);
        // The user can have saved it again since then.
        if (copy && isWaiting(copy)) await upload(copy, userId, true);
      }).catch((err) => console.warn('This could not be sent again:', err))));
    },

    /**
     * Saves in this browser at once, so that a slow server cannot lose the work, and then on the server. Throws when neither worked.
     * "version" is the time of this change. The item can have a later one, when another computer changed it.
     */
    async save(item: Item): Promise<{ item: Item; place: SavePlace; version: string }> {
      if (isSavingStopped()) throw new ForgottenError();
      const before = copies.find(item.id);
      const updated = {
        ...item, createdAt: before?.createdAt ?? item.createdAt,
        updatedAt: timeAfter([item.updatedAt, ...(before ? [before.updatedAt] : [])]),
      };
      const owner = before?.owner ?? getPageAccount();
      const isSavedHere = copies.write(updated, { owner });
      return { ...await inOrder(item.id, () => upload(updated, owner, isSavedHere)), version: updated.updatedAt };
    },

    remove: (id: string): Promise<void> => inOrder(id, async () => {
      const copy = copies.find(id);
      // Without a copy here, the item came from the account of this page.
      await server.remove(id, copy ? copy.owner : getPageAccount());
      copies.remove((copy) => copy.id === id);
    }),
  };
}

/** A list that is kept in this browser and, for signed-in users, also on the server. */
export function createSyncedList<Item extends Saved>(options: ListOptions<Item>) {
  const server = createServerList<Item>(options);
  const { sendWaiting, ...writer } = createWriter(options, server);
  return { ...createReader(options.copies, server, sendWaiting), ...writer };
}
