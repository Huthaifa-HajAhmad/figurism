import { NextRequest, NextResponse } from 'next/server';
import { readJson } from '@/lib/api/read-json';
import { notFound, withUser } from '@/lib/api/with-user';
import { isSignInAvailable } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { toPaper } from '@/lib/papers/api-schema';
import { MAX_PAPER_BYTES, sentPaperSchema } from '@/lib/papers/schema';
import { storePaper } from '@/lib/papers/server-papers';

export function GET(req: NextRequest) {
  // Without accounts, every paper is in the browser.
  if (!isSignInAvailable) return NextResponse.json({ papers: [], userId: null });
  return withUser(req, async (userId) => {
    const papers = await prisma.paper.findMany({ where: { userId }, orderBy: { updatedAt: 'desc' } });
    return NextResponse.json({ papers: papers.map(toPaper), userId });
  });
}

/** Creates a paper or replaces it. The browser chooses the id, so that both copies stay the same paper. */
export function POST(req: NextRequest) {
  return withUser(req, async (userId) => {
    const body = await readJson(req, MAX_PAPER_BYTES);
    if (body === 'too-large') return NextResponse.json({ error: 'The paper is too large' }, { status: 413 });
    const parsed = sentPaperSchema.safeParse(body.content);
    if (!parsed.success) return NextResponse.json({ error: 'The request does not contain a valid paper' }, { status: 400 });
    const stored = await storePaper(userId, parsed.data);
    return stored ? NextResponse.json({ paper: toPaper(stored), persisted: true }) : notFound('Paper');
  });
}
