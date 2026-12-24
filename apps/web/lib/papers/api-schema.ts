import type { Paper as PaperRow, Prisma } from '@prisma/client';
import type { Paper } from './paper';
import type { PaperContent } from './schema';

/** Turns a browser's paper into the columns of the database table. */
export function toPaperColumns({ title, journal, paletteId, figures }: PaperContent) {
  return { title, content: { journal, paletteId, figures } as unknown as Prisma.InputJsonObject };
}

/** Turns a database row into the paper that the browser uses. */
export function toPaper({ id, title, content, createdAt, updatedAt }: PaperRow): Paper {
  return {
    ...(content as unknown as Omit<PaperContent, 'id' | 'title'>), id, title, createdAt: createdAt.toISOString(), updatedAt: updatedAt.toISOString(),
  };
}
