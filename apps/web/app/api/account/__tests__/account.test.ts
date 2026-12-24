// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';

const { auth, user } = vi.hoisted(() => ({ auth: vi.fn(), user: { deleteMany: vi.fn() } }));
vi.mock('@/lib/auth', () => ({ auth }));
vi.mock('@/lib/prisma', () => ({ default: { user } }));

import { DELETE } from '../route';

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('DATABASE_URL', 'postgresql://test');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

it('deletes only the account of the user who asks', async () => {
  auth.mockResolvedValue({ user: { id: 'ann' } });
  expect((await DELETE()).status).toBe(200);
  expect(user.deleteMany.mock.calls).toEqual([[{ where: { id: 'ann' } }]]);
});

it('refuses guests', async () => {
  auth.mockResolvedValue(null);
  expect((await DELETE()).status).toBe(401);
  expect(user.deleteMany).not.toHaveBeenCalled();
});

it('says when the database failed, so that nobody believes the data is gone', async () => {
  auth.mockResolvedValue({ user: { id: 'ann' } });
  user.deleteMany.mockRejectedValue(new Error('database is down'));
  expect((await DELETE()).status).toBe(500);
});
