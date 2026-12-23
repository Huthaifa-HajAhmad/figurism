import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { figureInputSchema, toFigureColumns, toSavedFigure } from '@/lib/figures/api-schema';

export async function GET() {
  const userId = (await auth())?.user?.id;
  if (!userId || !process.env.DATABASE_URL) {
    return NextResponse.json({ figures: [] });
  }

  try {
    const figures = await prisma.figure.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
    return NextResponse.json({ figures: figures.map(toSavedFigure) });
  } catch (err) {
    console.error('Error fetching figures:', err);
    return NextResponse.json({ error: 'Could not load figures' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const parsed = figureInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'The request does not contain a valid figure' }, { status: 400 });
  }
  const input = parsed.data;
  const id = input.id ?? `fig_${crypto.randomUUID()}`;

  const userId = (await auth())?.user?.id;
  if (!userId || !process.env.DATABASE_URL) {
    // Guests keep their figures in the browser. "persisted: false" says the server stored nothing.
    const now = new Date().toISOString();
    return NextResponse.json({
      figure: { ...input, id, createdAt: now, updatedAt: now },
      persisted: false,
      message: 'Saved in guest mode',
    });
  }

  try {
    const existing = await prisma.figure.findUnique({ where: { id }, select: { userId: true } });
    if (existing && existing.userId !== userId) {
      return NextResponse.json({ error: 'Figure not found' }, { status: 404 });
    }

    const columns = toFigureColumns(input);
    const figure = await prisma.figure.upsert({
      where: { id },
      update: columns,
      create: { ...columns, id, userId },
    });
    return NextResponse.json({ figure: toSavedFigure(figure), persisted: true });
  } catch (err) {
    console.error('Error saving figure:', err);
    return NextResponse.json({ error: 'Failed to save figure to database' }, { status: 500 });
  }
}
