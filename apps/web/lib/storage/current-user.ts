/** The user when the server was last asked on this page, or null for a guest. It is undefined before the first answer. */
let lastKnown: string | null | undefined;

/**
 * The first account that this page knew. New work on the page belongs to it, also after its session has ended,
 * or after another person signed in in another tab. Signing out loads the page again, and then it is empty.
 */
let pageAccount: string | undefined;

export const getPageAccount = () => pageAccount;

/** Undefined means that nothing is known, like on a new page. */
export function rememberUserId(userId: string | null | undefined): void {
  lastKnown = userId;
  pageAccount = userId === undefined ? undefined : pageAccount ?? userId ?? undefined;
}

/**
 * The signed-in user, or null for a guest. NextAuth, the sign-in library, answers this request.
 * Without an answer, for example offline, it is the last known user, or undefined.
 */
export async function getUserId(): Promise<string | null | undefined> {
  try {
    const res = await fetch('/api/auth/session', { cache: 'no-store' });
    if (res.ok) rememberUserId((await res.json())?.user?.id ?? null);
  } catch (err) {
    console.warn('The server could not say who is signed in:', err);
  }
  return lastKnown;
}

/** Another user of this browser must not see the work of an account. If we do not know who asks, all of it is shown. */
export const isShownTo = ({ owner }: { owner?: string }, userId: string | null | undefined) =>
  owner === undefined || userId === undefined || owner === userId;
