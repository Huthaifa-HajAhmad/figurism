import { NextRequest, NextResponse } from 'next/server';
import { notFound, withUser } from '@/lib/api/with-user';
import prisma from '@/lib/prisma';
import { toPaper, toPaperColumns } from '@/lib/papers/api-schema';
import { paperSchema } from '@/lib/papers/schema';

export function GET() {
  return withUser('Papers', async (userId) => {
    const papers = await prisma.paper.findMany({ where: { userId }, orderBy: { updatedAt: 'desc' } });
    return NextResponse.json({ papers: papers.map(toPaper) });
  });
}

/** Creates a paper or replaces it. The browser chooses the id, so that both copies stay the same paper. */
export function POST(req: NextRequest) {
  return withUser('Paper', async (userId) => {
    const parsed = paperSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: 'The request does not contain a valid paper' }, { status: 400 });
    const { id } = parsed.data;
    const existing = await prisma.paper.findUnique({ where: { id }, select: { userId: true } });
    if (existing && existing.userId !== userId) return notFound('Paper');

    const columns = toPaperColumns(parsed.data);
    const paper = await prisma.paper.upsert({ where: { id }, update: columns, create: { ...columns, id, userId } });
    return NextResponse.json({ paper: toPaper(paper), persisted: true });
  });
}
