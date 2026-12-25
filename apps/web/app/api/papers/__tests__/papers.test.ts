// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { createPaper } from '@/lib/papers/paper';
import { MAX_PAPER_BYTES } from '@/lib/papers/schema';

const { paper, auth } = vi.hoisted(() => ({
  auth: vi.fn(),
  paper: { findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), upsert: vi.fn(), deleteMany: vi.fn() },
}));
vi.mock('@/lib/auth', () => ({ auth }));
vi.mock('@/lib/prisma', () => ({ default: { paper } }));

import { GET as listPapers, POST } from '../route';
import { DELETE, GET } from '../[id]/route';

const { id, title, journal, paletteId, figures } = createPaper('Alice paper', 'ajhg');
const row = { id, title, content: { journal, paletteId, figures }, userId: 'alice', createdAt: new Date('2026-01-01'), updatedAt: new Date('2026-01-02') };
const isAlices = ({ where }: { where: { id?: string; userId?: string } }) => (where.id ?? id) === id && (where.userId ?? 'alice') === 'alice';

const context = { params: Promise.resolve({ id }) };
const request = (method: string, body?: unknown) => new NextRequest(`http://localhost/api/papers/${id}`, { method, body: body === undefined ? undefined : JSON.stringify(body) });
const signInAs = (user: string | null) => auth.mockResolvedValue(user ? { user: { id: user } } : null);

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('DATABASE_URL', 'postgresql://test');
  vi.spyOn(console, 'error').mockImplementation(() => {});
  paper.findUnique.mockImplementation(async (query) => (isAlices(query) ? row : null));
  paper.findFirst.mockImplementation(async (query) => (isAlices(query) ? row : null));
  paper.findMany.mockImplementation(async (query) => (isAlices(query) ? [row] : []));
  paper.deleteMany.mockImplementation(async (query) => ({ count: isAlices(query) ? 1 : 0 }));
  paper.upsert.mockImplementation(async ({ create }) => ({ ...row, ...create }));
});

it('gives the owner the paper as the browser stored it', async () => {
  signInAs('alice');
  const [stored] = (await (await listPapers()).json()).papers;
  expect(stored).toMatchObject({ id, title: 'Alice paper', journal: 'ajhg', figures });
  expect((await (await GET(request('GET'), context)).json()).paper).toEqual(stored);
});

it.each([['a guest', null, 401], ['another user', 'mallory', 404]])('lets %s neither read nor change nor delete it', async (_, user, status) => {
  signInAs(user);
  const answers = [await GET(request('GET'), context), await POST(request('POST', { ...row.content, id, title: 'stolen' })), await DELETE(request('DELETE'), context)];
  expect(answers.map((answer) => answer.status)).toEqual([status, status, status]);
  expect(paper.upsert).not.toHaveBeenCalled();
});

it('stores a valid paper for the user, and refuses anything else', async () => {
  signInAs('bob');
  const mine = createPaper('Bob paper', 'gim');
  expect((await (await POST(request('POST', mine))).json()).persisted).toBe(true);
  expect(paper.upsert.mock.calls[0][0].create).toMatchObject({ id: mine.id, userId: 'bob', title: 'Bob paper' });
  expect((await POST(request('POST', { ...mine, figures: [{ id: 'x' }] }))).status).toBe(400);
});

it('stores no other fields, so that no table can come in with a panel', async () => {
  signInAs('bob');
  const mine = createPaper('Bob paper', 'gim');
  mine.figures[0].panels = [{ id: 'p', slotIndex: 0, chartId: 'fig_1', data: [{ name: 'Jane' }] } as never];
  await POST(request('POST', mine));
  expect(JSON.stringify(paper.upsert.mock.calls[0][0])).not.toContain('Jane');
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
  const send = (account: string) => POST(new NextRequest('http://localhost/api/papers', {
    method: 'POST', headers: { 'x-figurism-account': account }, body: JSON.stringify(createPaper('New paper', 'gim')),
  }));
  expect((await send('alice')).status).toBe(409);
  expect(paper.upsert).not.toHaveBeenCalled();
  expect((await send('bob')).status).toBe(200);
});
