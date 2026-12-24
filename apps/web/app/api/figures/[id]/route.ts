import { NextRequest, NextResponse } from 'next/server';
import { notFound, withUser } from '@/lib/api/with-user';
import prisma from '@/lib/prisma';
import { figureInputSchema, toFigureColumns, toSavedFigure } from '@/lib/figures/api-schema';

type Context = { params: Promise<{ id: string }> };

const missing = () => notFound('Figure');

export function GET(_req: NextRequest, { params }: Context) {
  return withUser('Figure', async (userId) => {
    const { id } = await params;
    const figure = await prisma.figure.findFirst({ where: { id, userId } });
    return figure ? NextResponse.json({ figure: toSavedFigure(figure) }) : missing();
  });
}

export function PUT(req: NextRequest, { params }: Context) {
  return withUser('Figure', async (userId) => {
    const { id } = await params;
    const existing = await prisma.figure.findFirst({ where: { id, userId } });
    if (!existing) return missing();

    // Fields the browser leaves out keep their stored value.
    const changes = await req.json().catch(() => null);
    const parsed = figureInputSchema.safeParse({ ...toSavedFigure(existing), ...changes });
    if (!parsed.success) {
      return NextResponse.json({ error: 'The request does not contain a valid figure' }, { status: 400 });
    }
    const figure = await prisma.figure.update({ where: { id }, data: toFigureColumns(parsed.data) });
    return NextResponse.json({ figure: toSavedFigure(figure) });
  });
}

export function DELETE(_req: NextRequest, { params }: Context) {
  return withUser('Figure', async (userId) => {
    const { id } = await params;
    const { count } = await prisma.figure.deleteMany({ where: { id, userId } });
    return count > 0 ? NextResponse.json({ success: true }) : missing();
  });
}
