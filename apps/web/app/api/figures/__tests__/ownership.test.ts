// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const { figure, auth } = vi.hoisted(() => ({
  auth: vi.fn(),
  figure: {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    upsert: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
}));

vi.mock('@/lib/auth', () => ({ auth }));
vi.mock('@/lib/prisma', () => ({ default: { figure } }));

import { GET as listFigures, POST } from '../route';
import { DELETE, GET, PUT } from '../[id]/route';
import { MAX_REQUESTS_PER_MINUTE } from '@/lib/api/request-limit';
import { MAX_FIGURE_BYTES } from '@/lib/figures/read-figure-input';

const aliceFigure = {
  id: 'fig_alice',
  title: 'Alice figure',
  templateId: 'bar-chart',
  dataSnapshot: { headers: ['a'], rows: [[1]], isPersonalDataReviewed: true },
  editorState: { journalPreset: 'gim' },
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-02'),
  userId: 'alice',
};

const reviewed = { headers: ['a'], rows: [[1]], isPersonalDataReviewed: true };

const context = { params: Promise.resolve({ id: aliceFigure.id }) };

function request(method: string, body?: unknown) {
  return new NextRequest('http://localhost/api/figures/fig_alice', {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function signInAs(id: string | null) {
  auth.mockResolvedValue(id ? { user: { id } } : null);
}

/** A tiny stand-in for the database: it holds one figure, which belongs to Alice. */
function matches(where: { id?: string; userId?: string }) {
  const idMatches = where.id === undefined || where.id === aliceFigure.id;
  const ownerMatches = where.userId === undefined || where.userId === aliceFigure.userId;
  return idMatches && ownerMatches;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('DATABASE_URL', 'postgresql://test');
  vi.spyOn(console, 'error').mockImplementation(() => {});
  figure.findUnique.mockImplementation(async ({ where }) => (matches(where) ? aliceFigure : null));
  figure.findFirst.mockImplementation(async ({ where }) => (matches(where) ? aliceFigure : null));
  figure.deleteMany.mockImplementation(async ({ where }) => ({ count: matches(where) ? 1 : 0 }));
  figure.update.mockResolvedValue(aliceFigure);
  figure.upsert.mockResolvedValue(aliceFigure);
  figure.create.mockResolvedValue(aliceFigure);
});

describe('a figure can only be reached by its owner', () => {
  it('lets the owner read it', async () => {
    signInAs('alice');
    const res = await GET(request('GET'), context);
    expect(res.status).toBe(200);
    expect((await res.json()).figure).toMatchObject({ id: 'fig_alice', journalPreset: 'gim' });
  });

  it.each([
    ['a guest', null, 401],
    ['another user', 'mallory', 404],
  ])('refuses to show it to %s', async (_who, user, status) => {
    signInAs(user);
    expect((await GET(request('GET'), context)).status).toBe(status);
  });

  it.each([
    ['a guest', null, 401],
    ['another user', 'mallory', 404],
  ])('refuses to delete it for %s', async (_who, user, status) => {
    signInAs(user);
    const res = await DELETE(request('DELETE'), context);
    expect(res.status).toBe(status);
    expect(figure.delete).not.toHaveBeenCalled();
  });

  it('refuses to change it for another user, by PUT or by POST with the same id', async () => {
    signInAs('mallory');
    const put = await PUT(request('PUT', { title: 'stolen' }), context);
    const post = await POST(request('POST', { id: 'fig_alice', title: 'stolen', templateId: 'bar-chart', dataSnapshot: reviewed }));
    expect([put.status, post.status]).toEqual([404, 404]);
    expect(figure.update).not.toHaveBeenCalled();
    expect(figure.upsert).not.toHaveBeenCalled();
  });

  it('lets the owner delete it', async () => {
    signInAs('alice');
    expect((await DELETE(request('DELETE'), context)).status).toBe(200);
  });
});

describe('saving', () => {
  it('keeps the id the browser chose, so the local and server copies stay the same figure', async () => {
    signInAs('alice');
    figure.findUnique.mockResolvedValue(null);
    await POST(request('POST', { id: 'fig_new', title: 'New', templateId: 'bar-chart', dataSnapshot: reviewed }));
    expect(figure.upsert.mock.calls[0][0].create).toMatchObject({ id: 'fig_new', userId: 'alice' });
  });

  it('answers 400 for a body that is not a figure', async () => {
    signInAs('alice');
    expect((await POST(request('POST', { title: 42 }))).status).toBe(400);
    expect((await POST(request('POST', []))).status).toBe(400);
    expect((await PUT(request('PUT', ['text']), context)).status).toBe(400);
  });

  it('answers 413 for a figure above the size limit, and does not store it', async () => {
    signInAs('alice');
    const large = { title: 'Large', dataSnapshot: { headers: ['a'], rows: [['x'.repeat(MAX_FIGURE_BYTES)]] } };
    const post = await POST(request('POST', large));
    const put = await PUT(request('PUT', large), context);
    expect([post.status, put.status]).toEqual([413, 413]);
    expect(figure.upsert).not.toHaveBeenCalled();
    expect(figure.update).not.toHaveBeenCalled();
  });

  it('refuses a figure when the user has not decided about personal data in it', async () => {
    signInAs('alice');
    const undecided = { title: 'New', dataSnapshot: { headers: ['name'], rows: [['A']] } };
    const answers = [
      await POST(request('POST', undecided)),
      await POST(request('POST', { ...undecided, dataSnapshot: { ...undecided.dataSnapshot, isPersonalDataReviewed: 'yes' } })),
      await PUT(request('PUT', undecided), context),
    ];
    expect(answers.map(({ status }) => status)).toEqual([422, 422, 422]);
    expect(figure.upsert).not.toHaveBeenCalled();
    expect(figure.update).not.toHaveBeenCalled();
  });

  it('measures the size itself, because a request does not have to tell its length', async () => {
    signInAs('alice');
    const part = new TextEncoder().encode('x'.repeat(1024 * 1024));
    let sent = 0;
    const body = new ReadableStream({ pull: (controller) => { sent += 1; controller.enqueue(part); } });
    const endless = new NextRequest('http://localhost/api/figures', { method: 'POST', body, duplex: 'half' } as ConstructorParameters<typeof NextRequest>[1]);
    expect((await POST(endless)).status).toBe(413);
    expect(sent).toBeLessThan(10);
  });
});

describe('the number of requests', () => {
  afterEach(() => { vi.useRealTimers(); });

  it('is limited for each user, for reading and for saving, and starts again after a minute', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime('2030-01-01T10:00:00Z');
    figure.findMany.mockResolvedValue([]);
    signInAs('eager');
    for (let i = 0; i < MAX_REQUESTS_PER_MINUTE; i += 1) expect((await listFigures()).status).toBe(200);

    const refused = await listFigures();
    expect([refused.status, refused.headers.get('Retry-After')]).toEqual([429, '60']);
    expect((await POST(request('POST', { title: 'New', dataSnapshot: reviewed }))).status).toBe(429);
    expect((await GET(request('GET'), context)).status).toBe(429);

    signInAs('alice');
    expect((await listFigures()).status).toBe(200);
    signInAs('eager');
    vi.setSystemTime('2030-01-01T10:01:00Z');
    expect((await listFigures()).status).toBe(200);
    // The clock of a server can be set back.
    for (let i = 0; i < MAX_REQUESTS_PER_MINUTE; i += 1) await listFigures();
    vi.setSystemTime('2030-01-01T09:00:00Z');
    expect((await listFigures()).status).toBe(200);
  });
});

it('reports a database failure instead of pretending the user has no figures', async () => {
  signInAs('alice');
  figure.findMany.mockRejectedValue(new Error('database is down'));
  expect((await listFigures()).status).toBe(500);
});

it('tells the browser whose figures these are, so that it can sort out its own copies', async () => {
  signInAs('alice');
  figure.findMany.mockResolvedValue([aliceFigure]);
  expect(await (await listFigures()).json()).toMatchObject({ userId: 'alice', figures: [{ id: 'fig_alice' }] });
  signInAs(null);
  expect(await (await listFigures()).json()).toEqual({ userId: null, figures: [] });
});

it('does not store a figure for the person who is signed in now when the page named another account', async () => {
  signInAs('mallory');
  figure.findUnique.mockResolvedValue(null);
  const send = (account: string) => POST(new NextRequest('http://localhost/api/figures', {
    method: 'POST', headers: { 'x-figurism-account': account }, body: JSON.stringify({ id: 'fig_new', title: 'New', templateId: 'bar-chart', dataSnapshot: reviewed }),
  }));
  expect((await send('alice')).status).toBe(409);
  expect(figure.upsert).not.toHaveBeenCalled();
  expect((await send('mallory')).status).toBe(200);
});
