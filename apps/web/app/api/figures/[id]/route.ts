import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { figureInputSchema, toFigureColumns, toSavedFigure } from '@/lib/figures/api-schema';

type Context = { params: Promise<{ id: string }> };

// Another user's figure gets the same answer as a missing one, so ids cannot be probed.
const notFound = () => NextResponse.json({ error: 'Figure not found' }, { status: 404 });

/** Runs the handler only for a signed-in user, and turns a database failure into a 500 answer. */
async function withUser(handler: (userId: string) => Promise<NextResponse>) {
  const userId = (await auth())?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Sign in to use saved figures' }, { status: 401 });
  }
  if (!process.env.DATABASE_URL) return notFound();

  try {
    return await handler(userId);
  } catch (err) {
    console.error('Error in /api/figures/[id]:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function GET(_req: NextRequest, { params }: Context) {
  return withUser(async (userId) => {
    const { id } = await params;
    const figure = await prisma.figure.findFirst({ where: { id, userId } });
    return figure ? NextResponse.json({ figure: toSavedFigure(figure) }) : notFound();
  });
}

export function PUT(req: NextRequest, { params }: Context) {
  return withUser(async (userId) => {
    const { id } = await params;
    const existing = await prisma.figure.findFirst({ where: { id, userId } });
    if (!existing) return notFound();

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
  return withUser(async (userId) => {
    const { id } = await params;
    const { count } = await prisma.figure.deleteMany({ where: { id, userId } });
    return count > 0 ? NextResponse.json({ success: true }) : notFound();
  });
}
