import { askServer } from './ask-server';

/** The user when the server was last asked on this page, or null for a guest. It is undefined before the first answer. */
let lastKnown: string | null | undefined;

/**
 * The first account that this page knew. New work on the page belongs to it, also after its session has ended,
 * or after another person signed in in another tab. Signing out loads the page again, and then it is empty.
 */
let pageAccount: string | undefined;

export const getPageAccount = () => pageAccount;

/** True while the server did not say who is signed in, for example offline. The page then shows the work of everybody, see isShownTo. */
export const isUserUnknown = () => lastKnown === undefined;

/** A signed-out user leaves nothing behind: until the page loads again, it stores and sends no work any more. */
let isStopped = false;
export const stopSaving = () => { isStopped = true; };
export const isSavingStopped = () => isStopped;

/** The page hears this event when the server names another account than the one that the page belongs to. */
export const ACCOUNT_CHANGED = 'figurism:account-changed';

/** Undefined means that nothing is known, like on a new page. */
export function rememberUserId(userId: string | null | undefined): void {
  lastKnown = userId;
  if (userId === undefined) isStopped = false;
  pageAccount = userId === undefined ? undefined : pageAccount ?? userId ?? undefined;
  if (userId && userId !== pageAccount) window.dispatchEvent(new Event(ACCOUNT_CHANGED));
}

/**
 * The signed-in user, or null for a guest. NextAuth, the sign-in library, answers this request.
 * Without an answer, for example offline, it is the last known user, or undefined.
 */
export async function getUserId(): Promise<string | null | undefined> {
  try {
    const res = await askServer('/api/auth/session');
    if (res.ok) rememberUserId((await res.json())?.user?.id ?? null);
  } catch (err) {
    console.warn('The server could not say who is signed in:', err);
  }
  return lastKnown;
}

/** Another user of this browser must not see the work of an account. If we do not know who asks, all of it is shown. */
export const isShownTo = ({ owner }: { owner?: string }, userId: string | null | undefined) =>
  owner === undefined || userId === undefined || owner === userId;
