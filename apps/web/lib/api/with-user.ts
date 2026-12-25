import { NextResponse, type NextRequest } from 'next/server';
import { auth, isSignInAvailable } from '@/lib/auth';
import { refuseOtherAccount } from './other-account';
import { refuseTooMany, type RequestKind } from './request-limit';

/** Another user's item gets the same answer as a missing one, so ids cannot be probed. */
export const notFound = (name: string) => NextResponse.json({ error: `${name} not found` }, { status: 404 });

/**
 * Runs the handler only for a signed-in user, and turns a database failure into a 500 answer.
 * Everybody else is refused before the content of the request is read.
 */
export async function withUser(req: NextRequest, handler: (userId: string) => Promise<NextResponse>, kind: RequestKind = 'work') {
  const userId = (await auth())?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  }
  if (!isSignInAvailable) {
    return NextResponse.json({ error: 'This server has no accounts' }, { status: 404 });
  }

  const refusal = refuseOtherAccount(req, userId) ?? refuseTooMany(userId, kind);
  if (refusal) return refusal;

  try {
    const answer = await handler(userId);
    // The browser must not keep research data in its own cache, because signing out could not remove it from there.
    answer.headers.set('Cache-Control', 'no-store');
    return answer;
  } catch (err) {
    console.error('The database request failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
