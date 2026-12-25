// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { createPaper } from '@/lib/papers/paper';
import { MAX_PAPER_BYTES } from '@/lib/papers/schema';

const { auth } = vi.hoisted(() => ({ auth: vi.fn() }));
vi.mock('@/lib/auth', () => ({ auth }));
vi.mock('@/lib/prisma', async () => ({ default: await (await import('@/test/database')).createTestDatabase() }));

import prisma from '@/lib/prisma';
import { startWithUsers } from '@/test/database';
import { GET as listPapers, POST } from '../route';
import { DELETE, GET } from '../[id]/route';

const alices = createPaper('Alice paper', 'ajhg');
const { id, figures } = alices;

const context = { params: Promise.resolve({ id }) };
const request = (method: string, body?: unknown) => new NextRequest(`http://localhost/api/papers/${id}`, { method, body: body === undefined ? undefined : JSON.stringify(body) });
const signInAs = (user: string | null) => auth.mockResolvedValue(user ? { user: { id: user } } : null);
const stored = (paperId = id) => prisma.paper.findUnique({ where: { id: paperId } });

beforeEach(async () => {
  vi.stubEnv('DATABASE_URL', 'postgresql://test');
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await startWithUsers(prisma, ['alice', 'bob', 'mallory']);
  signInAs('alice');
  expect((await POST(request('POST', alices))).status).toBe(200);
});

it('gives the owner the paper as the browser stored it', async () => {
  signInAs('alice');
  const [listed] = (await (await listPapers(request('GET'))).json()).papers;
  expect(listed).toMatchObject({ id, title: 'Alice paper', journal: 'ajhg', figures, updatedAt: alices.updatedAt });
  expect((await (await GET(request('GET'), context)).json()).paper).toEqual(listed);
});

it.each([['a guest', null, 401], ['another user', 'mallory', 404]])('lets %s neither read nor change nor delete it', async (_, user, status) => {
  signInAs(user);
  const answers = [await GET(request('GET'), context), await POST(request('POST', { ...alices, title: 'stolen', updatedAt: '2099-01-01T00:00:00.000Z' })), await DELETE(request('DELETE'), context)];
  expect(answers.map((answer) => answer.status)).toEqual([status, status, status]);
  expect(await stored()).toMatchObject({ title: 'Alice paper', userId: 'alice' });
});

it('stores a valid paper for the user, and refuses anything else', async () => {
  signInAs('bob');
  const mine = createPaper('Bob paper', 'gim');
  expect((await (await POST(request('POST', mine))).json()).persisted).toBe(true);
  expect(await stored(mine.id)).toMatchObject({ userId: 'bob', title: 'Bob paper' });
  expect((await POST(request('POST', { ...mine, figures: [{ id: 'x' }] }))).status).toBe(400);
});

it('stores no other fields, so that no table can come in with a panel', async () => {
  signInAs('bob');
  const mine = createPaper('Bob paper', 'gim');
  mine.figures[0].panels = [{ id: 'p', slotIndex: 0, chartId: 'fig_1', data: [{ name: 'Jane' }] } as never];
  await POST(request('POST', mine));
  expect(JSON.stringify(await stored(mine.id))).toContain('fig_1');
  expect(JSON.stringify(await stored(mine.id))).not.toContain('Jane');
});

it.each([
  ['a gap that leaves no room', { gap: 1e9 }], ['a height that no page has', { canvasHeight: 1e300 }], ['giant letters', { panelLetterFontSize: 1e9 }],
])('refuses %s', async (_, wrong) => {
  signInAs('bob');
  const mine = createPaper('Bob paper', 'gim');
  expect((await POST(request('POST', { ...mine, figures: [{ ...mine.figures[0], ...wrong }] }))).status).toBe(400);
});

it('refuses a request that is far larger than a paper', async () => {
  signInAs('bob');
  expect((await POST(request('POST', { text: 'x'.repeat(MAX_PAPER_BYTES) }))).status).toBe(413);
});

it('does not store a paper for the person who is signed in now when the page named another account', async () => {
  signInAs('bob');
  const mine = createPaper('New paper', 'gim');
  const send = (account: string) => POST(new NextRequest('http://localhost/api/papers', {
    method: 'POST', headers: { 'x-figurism-account': account }, body: JSON.stringify(mine),
  }));
  expect((await send('alice')).status).toBe(409);
  expect(await stored(mine.id)).toBeNull();
  expect((await send('bob')).status).toBe(200);
});

it('keeps the later change when an older one arrives after it, and answers with the later one', async () => {
  const change = (title: string, updatedAt: string) => POST(request('POST', { ...alices, title, updatedAt }));
  await change('New', '2099-01-01T00:00:01.000Z');
  expect((await (await change('Old', '2099-01-01T00:00:00.000Z')).json()).paper.title).toBe('New');
  expect((await stored())?.title).toBe('New');
  await change('Newest', '2099-01-01T00:00:02.000Z');
  expect((await stored())?.title).toBe('Newest');
});
