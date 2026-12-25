import type { Figure, Prisma } from '@prisma/client';
import { waitForOtherWrites } from '@/lib/api/user-lock';
import prisma from '@/lib/prisma';
import { toFigureColumns } from './api-schema';
import type { SentFigure } from './read-figure-input';

type Database = Prisma.TransactionClient;

/** Deletes a table that no chart of the user shows any more. */
const deleteUnusedTable = (db: Database, userId: string, id: string) => db.dataTable.deleteMany({ where: { userId, id, figures: { none: {} } } });

/**
 * Stores a chart, with its table when that is new. A version that is already newer stays, and the browser gets that one.
 * Gives the reason when the chart cannot be stored.
 */
export function storeFigure(userId: string, { tableText, ...sent }: SentFigure): Promise<Figure | 'not-found' | 'table-missing'> {
  return prisma.$transaction(async (db) => {
    await waitForOtherWrites(db, userId);
    const existing = await db.figure.findUnique({ where: { id: sent.id } });
    if (existing && existing.userId !== userId) return 'not-found';
    const columns = toFigureColumns(sent);
    if (existing && existing.updatedAt >= columns.updatedAt) return existing;

    if (tableText) await db.dataTable.createMany({ data: { userId, id: sent.tableId, content: tableText }, skipDuplicates: true });
    else if ((await db.dataTable.count({ where: { userId, id: sent.tableId } })) === 0) return 'table-missing';
    if (!existing) return db.figure.create({ data: { ...columns, id: sent.id, userId } });

    const stored = await db.figure.update({ where: { id: sent.id }, data: columns });
    if (existing.tableId !== sent.tableId) await deleteUnusedTable(db, userId, existing.tableId);
    return stored;
  });
}

/** Deletes a chart, and its table with it when no other chart shows it. Gives false when the user has no such chart. */
export function deleteFigure(userId: string, id: string): Promise<boolean> {
  return prisma.$transaction(async (db) => {
    await waitForOtherWrites(db, userId);
    const figure = await db.figure.findFirst({ where: { id, userId }, select: { tableId: true } });
    if (!figure) return false;
    await db.figure.deleteMany({ where: { id, userId } });
    await deleteUnusedTable(db, userId, figure.tableId);
    return true;
  });
}
