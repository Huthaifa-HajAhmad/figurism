import { NextRequest, NextResponse } from 'next/server';
import { notFound, withUser } from '@/lib/api/with-user';
import { toChartRecord } from '@/lib/figures/api-schema';
import { readFigureInput } from '@/lib/figures/read-figure-input';
import { storeFigure } from '@/lib/figures/server-figures';
import { isSignInAvailable } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { PART_MISSING } from '@/lib/storage/server-list';

/** Lists the charts without their tables. The library needs all of them, because it also shows which charts are in no paper. */
export function GET(req: NextRequest) {
  // Without accounts, every chart is in the browser.
  if (!isSignInAvailable) return NextResponse.json({ figures: [], userId: null });
  return withUser(req, async (userId) => {
    const figures = await prisma.figure.findMany({ where: { userId }, orderBy: { updatedAt: 'desc' } });
    return NextResponse.json({ figures: figures.map(toChartRecord), userId });
  });
}

/** Creates a chart or replaces it. The browser chooses the id, so that both copies stay the same chart. */
export function POST(req: NextRequest) {
  return withUser(req, async (userId) => {
    const sent = await readFigureInput(req);
    if (sent instanceof NextResponse) return sent;
    const stored = await storeFigure(userId, sent);
    if (stored === 'not-found') return notFound('Figure');
    if (stored === 'table-missing') return NextResponse.json({ error: 'Send the table of this figure too' }, { status: PART_MISSING });
    return NextResponse.json({ figure: toChartRecord(stored), persisted: true });
  });
}
