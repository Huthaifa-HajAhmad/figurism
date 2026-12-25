import { ACCOUNT_HEADER } from './account-header';
import { askServer, UPLOAD_SECONDS } from './ask-server';
import { rememberUserId } from './current-user';
import type { Saved } from './local-copies';

export interface ServerRoute<Item> {
  /** For example "/api/figures". */
  address: string;
  /** The name of one item and of the list in the answers of the server. */
  one: string;
  many: string;
  /** The server refuses more. The browser knows that before it sends anything. */
  maxBytes: number;
  /**
   * What is sent for an item. "isComplete" is true when the server said that it does not have a part of the item yet,
   * for example its table. Null means that the part is lost.
   */
  pack?: (item: Item, isComplete: boolean) => Promise<object | null>;
}

/** The server knows the item but not a part that it needs. In HTTP, 424 means "failed dependency". */
export const PART_MISSING = 424;

export interface ServerItems<Item> {
  items: Item[];
  /** False when the server could not be asked, so a signed-in user may have more items than these. */
  isComplete: boolean;
  /** The signed-in user, or null for a guest. It is missing when the server did not say it. */
  userId?: string | null;
}

/** The items of a signed-in user on the server. */
export function createServerList<Item extends Saved>({ address, one, many, maxBytes, pack = async (item) => item }: ServerRoute<Item>) {
  /** Gives the answer of the server, or the reason why nothing was sent. */
  async function post(item: Item, account: string, isComplete: boolean): Promise<Response | 'browser' | 'too-large'> {
    const packed = await pack(item, isComplete);
    if (!packed) return 'browser';
    const body = JSON.stringify(packed);
    if (new TextEncoder().encode(body).byteLength > maxBytes) return 'too-large';
    const headers = { 'Content-Type': 'application/json', [ACCOUNT_HEADER]: account };
    return askServer(address, { method: 'POST', headers, body }, UPLOAD_SECONDS);
  }

  return {
    async read(): Promise<ServerItems<Item>> {
      try {
        const res = await askServer(address, {}, UPLOAD_SECONDS);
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
        const res = await askServer(`${address}/${id}`);
        if (res.ok) return (await res.json())[one] ?? null;
        return res.status === 404 ? null : undefined;
      } catch {
        return undefined; // Offline: the copy in this browser is still available.
      }
    },

    /** Returns the item as the server stored it, or the reason why it is only in this browser. */
    async send(item: Item, account: string): Promise<Item | 'browser' | 'too-large'> {
      try {
        const first = await post(item, account, false);
        const res = first instanceof Response && first.status === PART_MISSING ? await post(item, account, true) : first;
        if (!(res instanceof Response)) return res;
        if (!res.ok) return res.status === 413 ? 'too-large' : 'browser';
        const answer = await res.json();
        return answer.persisted ? answer[one] : 'browser';
      } catch (err) {
        console.warn('Backend sync failed:', err);
        return 'browser';
      }
    },

    /** "account" is the owner of the item, or undefined for an item of a guest, which is only in this browser. */
    async remove(id: string, account: string | undefined): Promise<void> {
      if (!account) return;
      const res = await askServer(`${address}/${id}`, { method: 'DELETE', headers: { [ACCOUNT_HEADER]: account } }).catch(() => null);
      // 404 means that the account does not have the item.
      if (res?.ok || res?.status === 404) return;
      throw new Error(res?.status === 401
        ? `You are signed out, so the ${one} is still in your account. Sign in and delete it again.`
        : `The ${one} could not be deleted from the server. Please try again.`);
    },
  };
}
