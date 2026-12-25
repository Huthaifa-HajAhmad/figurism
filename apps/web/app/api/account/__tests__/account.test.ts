// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { startWithUsers } from '@/test/database';

const { auth } = vi.hoisted(() => ({ auth: vi.fn() }));
vi.mock('@/lib/auth', () => ({ auth }));
vi.mock('@/lib/prisma', async () => ({ default: await (await import('@/test/database')).createTestDatabase() }));

import prisma from '@/lib/prisma';
import { DELETE } from '../route';

const remove = async (account?: string) =>
  (await DELETE(new NextRequest('http://localhost/api/account', { method: 'DELETE', headers: account ? { 'x-figurism-account': account } : {} }))).status;

/** Everything that an account can have. */
async function addWork(userId: string) {
  const updatedAt = new Date('2026-01-01');
  await prisma.dataTable.create({ data: { userId, id: 't', content: '{}' } });
  await prisma.figure.create({ data: { id: `fig_${userId}`, userId, tableId: 't', title: '', templateId: '', journalPreset: '', tableFacts: {}, editorState: {}, updatedAt } });
  await prisma.paper.create({ data: { id: `paper_${userId}`, userId, title: '', content: {}, updatedAt } });
  await prisma.account.create({ data: { userId, type: 'oauth', provider: 'google', providerAccountId: userId } });
}

beforeEach(async () => {
  vi.stubEnv('DATABASE_URL', 'postgresql://test');
  vi.spyOn(console, 'error').mockImplementation(() => {});
  auth.mockResolvedValue({ user: { id: 'ann' } });
  await startWithUsers(prisma, ['ann', 'bob']);
  await addWork('ann');
  await addWork('bob');
});
afterEach(() => { vi.restoreAllMocks(); });

const counts = async () => [await prisma.user.count(), await prisma.dataTable.count(), await prisma.figure.count(), await prisma.paper.count(), await prisma.account.count()];

it('deletes the account of the user who asks with everything in it, and nothing of others', async () => {
  expect(await remove('ann')).toBe(200);
  expect(await counts()).toEqual([1, 1, 1, 1, 1]);
  expect(await prisma.user.findUnique({ where: { id: 'bob' } })).not.toBeNull();
  expect(await remove('ann')).toBe(200);
});

it('refuses guests, and a page of another account', async () => {
  expect(await remove('bob')).toBe(409);
  auth.mockResolvedValue(null);
  expect(await remove()).toBe(401);
  expect(await counts()).toEqual([2, 2, 2, 2, 2]);
});

it('says when the database failed, so that nobody believes the data is gone', async () => {
  vi.spyOn(prisma, '$transaction').mockRejectedValue(new Error('database is down'));
  expect(await remove()).toBe(500);
});
