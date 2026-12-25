import { NextRequest, NextResponse } from 'next/server';
import { notFound, withUser } from '@/lib/api/with-user';
import { toChartRecord } from '@/lib/figures/api-schema';
import { deleteFigure } from '@/lib/figures/server-figures';
import prisma from '@/lib/prisma';

type Context = { params: Promise<{ id: string }> };

export function GET(req: NextRequest, { params }: Context) {
  return withUser(req, async (userId) => {
    const { id } = await params;
    const figure = await prisma.figure.findFirst({ where: { id, userId } });
    return figure ? NextResponse.json({ figure: toChartRecord(figure) }) : notFound('Figure');
  });
}

export function DELETE(req: NextRequest, { params }: Context) {
  return withUser(req, async (userId) => {
    const { id } = await params;
    return (await deleteFigure(userId, id)) ? NextResponse.json({ success: true }) : notFound('Figure');
  });
}
