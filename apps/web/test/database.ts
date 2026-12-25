import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { PrismaClient } from '@prisma/client';
import { PrismaPGlite } from 'pglite-prisma-adapter';

const MIGRATIONS = path.resolve(__dirname, '../../../prisma/migrations');

/**
 * A real PostgreSQL that lives in the memory of the test, with the tables that the migrations make.
 * So a test also finds a query, a rule or a migration that the database would refuse.
 */
export async function createTestDatabase(): Promise<PrismaClient> {
  const server = new PGlite();
  const names = readdirSync(MIGRATIONS, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => name).sort();
  for (const name of names) await server.exec(readFileSync(path.join(MIGRATIONS, name, 'migration.sql'), 'utf8'));
  // The types of the adapter belong to an earlier version of Prisma. It works with this one.
  return new PrismaClient({ adapter: new PrismaPGlite(server) as never });
}

/** Deletes everything and adds these users. */
export async function startWithUsers(prisma: PrismaClient, ids: string[]): Promise<void> {
  await prisma.figure.deleteMany();
  await prisma.user.deleteMany();
  await prisma.user.createMany({ data: ids.map((id) => ({ id, email: `${id}@example.org` })) });
}
