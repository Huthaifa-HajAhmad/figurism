import { NextResponse } from 'next/server';

/** Far more than a person needs, and few enough to stop a program that sends without a pause. */
export const MAX_REQUESTS_PER_MINUTE = 60;
const MINUTE = 60_000;

let minuteStart = 0;
const counts = new Map<string, number>();

/**
 * Counts a request of this user. Gives the answer that refuses it when there were too many in this minute.
 * The numbers are kept in memory: when the app runs on several servers, each of them counts for itself.
 */
export function refuseTooMany(userId: string): NextResponse | null {
  const now = Date.now();
  if (now < minuteStart || now - minuteStart >= MINUTE) {
    minuteStart = now;
    counts.clear();
  }
  const count = (counts.get(userId) ?? 0) + 1;
  counts.set(userId, count);
  if (count <= MAX_REQUESTS_PER_MINUTE) return null;

  const secondsLeft = Math.ceil((minuteStart + MINUTE - now) / 1000);
  return NextResponse.json({ error: 'Too many requests. Please wait a minute.' }, { status: 429, headers: { 'Retry-After': `${secondsLeft}` } });
}
