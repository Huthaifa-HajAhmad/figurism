import { NextRequest, NextResponse } from 'next/server';
import { notFound, withUser } from '@/lib/api/with-user';
import prisma from '@/lib/prisma';
import { toPaper } from '@/lib/papers/api-schema';
import { deletePaper } from '@/lib/papers/server-papers';

type Context = { params: Promise<{ id: string }> };

export function GET(req: NextRequest, { params }: Context) {
  return withUser(req, async (userId) => {
    const { id } = await params;
    const paper = await prisma.paper.findFirst({ where: { id, userId } });
    return paper ? NextResponse.json({ paper: toPaper(paper) }) : notFound('Paper');
  });
}

export function DELETE(req: NextRequest, { params }: Context) {
  return withUser(req, async (userId) => {
    const { id } = await params;
    return (await deletePaper(userId, id)) ? NextResponse.json({ success: true }) : notFound('Paper');
  });
}
