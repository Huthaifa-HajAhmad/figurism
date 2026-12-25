import { NextResponse, type NextRequest } from 'next/server';
import { ACCOUNT_HEADER } from '@/lib/storage/account-header';

/** Refuses work that belongs to another account than the one that is signed in now. */
export function refuseOtherAccount(req: NextRequest, userId: string): NextResponse | null {
  const account = req.headers.get(ACCOUNT_HEADER);
  return account && account !== userId ? NextResponse.json({ error: 'Another account is signed in' }, { status: 409 }) : null;
}
