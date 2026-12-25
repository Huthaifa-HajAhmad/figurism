import type { Paper as PaperRow } from '@prisma/client';
import type { z } from 'zod';
import { waitForOtherWrites } from '@/lib/api/user-lock';
import prisma from '@/lib/prisma';
import { toPaperColumns } from './api-schema';
import type { sentPaperSchema } from './schema';

/**
 * Stores a paper. A version that is already newer stays, and the browser gets that one.
 * Gives null when the id belongs to a paper of another user.
 */
export function storePaper(userId: string, { updatedAt, ...sent }: z.infer<typeof sentPaperSchema>): Promise<PaperRow | null> {
  const { id } = sent;
  const columns = { ...toPaperColumns(sent), updatedAt: new Date(updatedAt) };
  return prisma.$transaction(async (db) => {
    await waitForOtherWrites(db, userId);
    const existing = await db.paper.findUnique({ where: { id } });
    if (!existing) return db.paper.create({ data: { ...columns, id, userId } });
    if (existing.userId !== userId) return null;
    return existing.updatedAt >= columns.updatedAt ? existing : db.paper.update({ where: { id }, data: columns });
  });
}

/** Gives false when the user has no such paper. */
export function deletePaper(userId: string, id: string): Promise<boolean> {
  return prisma.$transaction(async (db) => {
    await waitForOtherWrites(db, userId);
    return (await db.paper.deleteMany({ where: { id, userId } })).count > 0;
  });
}
