import { NextRequest, NextResponse } from 'next/server';
import { notFound, withUser } from '@/lib/api/with-user';
import prisma from '@/lib/prisma';
import { toFigureColumns, toSavedFigure } from '@/lib/figures/api-schema';
import { readFigureInput } from '@/lib/figures/read-figure-input';

type Context = { params: Promise<{ id: string }> };

export function GET(_req: NextRequest, { params }: Context) {
  return withUser(async (userId) => {
    const { id } = await params;
    const figure = await prisma.figure.findFirst({ where: { id, userId } });
    return figure ? NextResponse.json({ figure: toSavedFigure(figure) }) : notFound('Figure');
  });
}

export function PUT(req: NextRequest, { params }: Context) {
  return withUser(async (userId) => {
    const { id } = await params;
    const existing = await prisma.figure.findFirst({ where: { id, userId } });
    if (!existing) return notFound('Figure');

    const input = await readFigureInput(req, toSavedFigure(existing));
    if (input instanceof NextResponse) return input;
    const figure = await prisma.figure.update({ where: { id }, data: toFigureColumns(input) });
    return NextResponse.json({ figure: toSavedFigure(figure) });
  });
}

export function DELETE(_req: NextRequest, { params }: Context) {
  return withUser(async (userId) => {
    const { id } = await params;
    const { count } = await prisma.figure.deleteMany({ where: { id, userId } });
    return count > 0 ? NextResponse.json({ success: true }) : notFound('Figure');
  });
}
