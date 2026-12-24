import { NextRequest, NextResponse } from 'next/server';
import { notFound, withUser } from '@/lib/api/with-user';
import prisma from '@/lib/prisma';
import { toPaper } from '@/lib/papers/api-schema';

type Context = { params: Promise<{ id: string }> };

export function GET(_req: NextRequest, { params }: Context) {
  return withUser('Paper', async (userId) => {
    const { id } = await params;
    const paper = await prisma.paper.findFirst({ where: { id, userId } });
    return paper ? NextResponse.json({ paper: toPaper(paper) }) : notFound('Paper');
  });
}

export function DELETE(_req: NextRequest, { params }: Context) {
  return withUser('Paper', async (userId) => {
    const { id } = await params;
    const { count } = await prisma.paper.deleteMany({ where: { id, userId } });
    return count > 0 ? NextResponse.json({ success: true }) : notFound('Paper');
  });
}
