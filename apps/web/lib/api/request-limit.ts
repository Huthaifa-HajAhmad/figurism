import { NextResponse } from 'next/server';

/**
 * Far more than a person needs, and few enough to stop a program that sends without a pause.
 * A library loads the table of every chart that comes into view, so tables have their own number.
 */
export const REQUESTS_PER_MINUTE = { work: 60, table: 300 };
export type RequestKind = keyof typeof REQUESTS_PER_MINUTE;
const MINUTE = 60_000;

let minuteStart = 0;
const counts = new Map<string, number>();

/**
 * Counts a request of this user. Gives the answer that refuses it when there were too many in this minute.
 * The numbers are kept in memory: when the app runs on several servers, each of them counts for itself.
 */
export function refuseTooMany(userId: string, kind: RequestKind): NextResponse | null {
  const now = Date.now();
  if (now < minuteStart || now - minuteStart >= MINUTE) {
    minuteStart = now;
    counts.clear();
  }
  const key = `${kind} ${userId}`;
  const count = (counts.get(key) ?? 0) + 1;
  counts.set(key, count);
  if (count <= REQUESTS_PER_MINUTE[kind]) return null;

  const secondsLeft = Math.ceil((minuteStart + MINUTE - now) / 1000);
  return NextResponse.json({ error: 'Too many requests. Please wait a minute.' }, { status: 429, headers: { 'Retry-After': `${secondsLeft}` } });
}
