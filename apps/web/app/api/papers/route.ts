import { NextRequest, NextResponse } from 'next/server';
import { refuseOtherAccount } from '@/lib/api/other-account';
import { readJson } from '@/lib/api/read-json';
import { notFound, withUser } from '@/lib/api/with-user';
import prisma from '@/lib/prisma';
import { toPaper, toPaperColumns } from '@/lib/papers/api-schema';
import { MAX_PAPER_BYTES, paperSchema } from '@/lib/papers/schema';

export function GET() {
  // Without a database there are no accounts, so every paper is in the browser.
  if (!process.env.DATABASE_URL) return NextResponse.json({ papers: [], userId: null });
  return withUser(async (userId) => {
    const papers = await prisma.paper.findMany({ where: { userId }, orderBy: { updatedAt: 'desc' } });
    return NextResponse.json({ papers: papers.map(toPaper), userId });
  });
}

/** Creates a paper or replaces it. The browser chooses the id, so that both copies stay the same paper. */
export function POST(req: NextRequest) {
  return withUser(async (userId) => {
    const refusal = refuseOtherAccount(req, userId);
    if (refusal) return refusal;
    const body = await readJson(req, MAX_PAPER_BYTES);
    if (body === 'too-large') return NextResponse.json({ error: 'The paper is too large' }, { status: 413 });
    const parsed = paperSchema.safeParse(body.content);
    if (!parsed.success) return NextResponse.json({ error: 'The request does not contain a valid paper' }, { status: 400 });
    const { id } = parsed.data;
    const existing = await prisma.paper.findUnique({ where: { id }, select: { userId: true } });
    if (existing && existing.userId !== userId) return notFound('Paper');

    const columns = toPaperColumns(parsed.data);
    const paper = await prisma.paper.upsert({ where: { id }, update: columns, create: { ...columns, id, userId } });
    return NextResponse.json({ paper: toPaper(paper), persisted: true });
  });
}
