import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { refuseTooMany } from './request-limit';

/** Another user's item gets the same answer as a missing one, so ids cannot be probed. */
export const notFound = (name: string) => NextResponse.json({ error: `${name} not found` }, { status: 404 });

/** Runs the handler only for a signed-in user, and turns a database failure into a 500 answer. */
export async function withUser(handler: (userId: string) => Promise<NextResponse>) {
  const userId = (await auth())?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  }
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: 'This server has no accounts' }, { status: 404 });
  }

  const refusal = refuseTooMany(userId);
  if (refusal) return refusal;

  try {
    return await handler(userId);
  } catch (err) {
    console.error('The database request failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
