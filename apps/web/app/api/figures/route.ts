import { NextRequest, NextResponse } from 'next/server';
import { refuseOtherAccount } from '@/lib/api/other-account';
import { refuseTooMany } from '@/lib/api/request-limit';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { toFigureColumns, toSavedFigure } from '@/lib/figures/api-schema';
import { readFigureInput } from '@/lib/figures/read-figure-input';

export async function GET() {
  const userId = (await auth())?.user?.id;
  if (!userId || !process.env.DATABASE_URL) {
    return NextResponse.json({ figures: [], userId: null });
  }
  const refusal = refuseTooMany(userId);
  if (refusal) return refusal;

  try {
    const figures = await prisma.figure.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
    return NextResponse.json({ figures: figures.map(toSavedFigure), userId });
  } catch (err) {
    console.error('Error fetching figures:', err);
    return NextResponse.json({ error: 'Could not load figures' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const userId = (await auth())?.user?.id;
  const refusal = userId ? refuseTooMany(userId) ?? refuseOtherAccount(req, userId) : null;
  if (refusal) return refusal;

  const input = await readFigureInput(req);
  if (input instanceof NextResponse) return input;
  const id = input.id ?? `fig_${crypto.randomUUID()}`;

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
