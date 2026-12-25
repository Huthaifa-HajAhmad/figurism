import { ACCOUNT_HEADER } from './account-header';
import { rememberUserId } from './current-user';
import type { Saved } from './local-copies';

export interface ServerRoute {
  /** For example "/api/figures". */
  address: string;
  /** The name of one item and of the list in the answers of the server. */
  one: string;
  many: string;
}

export interface ServerItems<Item> {
  items: Item[];
  /** False when the server could not be asked, so a signed-in user may have more items than these. */
  isComplete: boolean;
  /** The signed-in user, or null for a guest. It is missing when the server did not say it. */
  userId?: string | null;
}

/** The items of a signed-in user on the server. */
export function createServerList<Item extends Saved>({ address, one, many }: ServerRoute) {
  return {
    async read(): Promise<ServerItems<Item>> {
      try {
        const res = await fetch(address, { cache: 'no-store' });
        if (res.ok) {
          const { [many]: items = [], userId = null } = await res.json();
          rememberUserId(userId);
          return { items, isComplete: true, userId };
        }
        // 401 means "not signed in". Guests have nothing on the server.
        return res.status === 401 ? { items: [], isComplete: true, userId: null } : { items: [], isComplete: false };
      } catch {
        return { items: [], isComplete: false }; // Offline: the items in this browser are still available.
      }
    },

    /** Gives null when the server says that it does not have the item, and undefined when it could not be asked. */
    async find(id: string): Promise<Item | null | undefined> {
      try {
        const res = await fetch(`${address}/${id}`, { cache: 'no-store' });
        if (res.ok) return (await res.json())[one] ?? null;
        return res.status === 404 ? null : undefined;
      } catch {
        return undefined; // Offline: the copy in this browser is still available.
      }
    },

    /** Returns the item as the server stored it, or the reason why it is only in this browser. */
    async send(item: Item, account: string): Promise<Item | 'browser' | 'too-large'> {
      const headers = { 'Content-Type': 'application/json', [ACCOUNT_HEADER]: account };
      try {
        const res = await fetch(address, { method: 'POST', headers, body: JSON.stringify(item) });
        if (!res.ok) return res.status === 413 ? 'too-large' : 'browser';
        const answer = await res.json();
        return answer.persisted ? answer[one] : 'browser';
      } catch (err) {
        console.warn('Backend sync failed:', err);
        return 'browser';
      }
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
