import { NextRequest, NextResponse } from 'next/server';
import { notFound, withUser } from '@/lib/api/with-user';
import prisma from '@/lib/prisma';

type Context = { params: Promise<{ id: string }> };

/** The table of a chart. It is stored together with a chart, so there is no way to send one alone. */
export function GET(req: NextRequest, { params }: Context) {
  return withUser(req, async (userId) => {
    const { id } = await params;
    const table = await prisma.dataTable.findUnique({ where: { userId_id: { userId, id } } });
    if (!table) return notFound('Table');
    return new NextResponse(table.content, { headers: { 'Content-Type': 'application/json' } });
  }, 'table');
}
