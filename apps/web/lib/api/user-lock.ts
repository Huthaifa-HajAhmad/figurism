import type { Prisma } from '@prisma/client';

/** Lets the writes of one user wait for each other, so that no chart gets a table that another request deletes at the same moment. */
export const waitForOtherWrites = (db: Prisma.TransactionClient, userId: string) => db.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR NO KEY UPDATE`;
