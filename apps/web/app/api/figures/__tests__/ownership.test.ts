// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { REQUESTS_PER_MINUTE } from '@/lib/api/request-limit';
import { MAX_FIGURE_BYTES } from '@/lib/figures/limits';
import { splitFigure } from '@/lib/figures/table-content';
import type { FigureDataSnapshot } from '@/lib/figures/types';
import { startWithUsers } from '@/test/database';

const signIn = vi.hoisted(() => ({ auth: vi.fn(), isSignInAvailable: true }));
const { auth } = signIn;
vi.mock('@/lib/auth', () => signIn);
vi.mock('@/lib/prisma', async () => ({ default: await (await import('@/test/database')).createTestDatabase() }));

import prisma from '@/lib/prisma';
import { GET as listFigures, POST } from '../route';
import { DELETE, GET } from '../[id]/route';
import { GET as getTable } from '../../tables/[id]/route';

const TABLE: FigureDataSnapshot = { headers: ['gene', 'p'], rows: [['TP53', 0.01], ['BRCA1', '<0.001']], isPersonalDataReviewed: true };

/** A chart as the browser packs it. */
function chart(id: string, { dataSnapshot = TABLE, updatedAt = '2026-01-01T10:00:00.000Z', title = id } = {}) {
  const { tableFacts, tableId, table } = splitFigure({
    id, title, templateId: 'bar-chart', journalPreset: 'gim', createdAt: updatedAt, updatedAt, dataSnapshot,
    editorState: { columnMappings: { x: 'gene' }, styles: {}, annotations: [], zoom: 100 },
  });
  const packed = { id, title, templateId: 'bar-chart', journalPreset: 'gim', updatedAt, editorState: { columnMappings: { x: 'gene' }, styles: {}, annotations: [], zoom: 100 }, tableId, tableFacts };
  return { packed, complete: { ...packed, table }, tableId };
}

const request = (method: string, body?: unknown, account?: string) => new NextRequest('http://localhost/api/figures', {
  method, body: body === undefined ? undefined : JSON.stringify(body), headers: account ? { 'x-figurism-account': account } : {},
});
const at = (id: string) => ({ params: Promise.resolve({ id }) });
const signInAs = (id: string | null) => auth.mockResolvedValue(id ? { user: { id } } : null);
const save = (body: unknown, account?: string) => POST(request('POST', body, account));
const list = async () => (await (await listFigures(request('GET'))).json()).figures as { id: string; title: string }[];
const readTable = (id: string) => getTable(request('GET'), at(id));

beforeEach(async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await startWithUsers(prisma, ['alice', 'mallory']);
  signInAs('alice');
});
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

describe('a chart and its table', () => {
  it('come back to their owner, and the list holds no table', async () => {
    const { complete, tableId } = chart('a');
    expect((await save(complete)).status).toBe(200);
    expect(await list()).toMatchObject([{ id: 'a', journalPreset: 'gim', tableId, updatedAt: '2026-01-01T10:00:00.000Z' }]);
    expect(JSON.stringify(await list())).not.toContain('BRCA1');
    expect((await (await GET(request('GET'), at('a'))).json()).figure).toMatchObject({ id: 'a', tableId });
    const table = await readTable(tableId);
    expect([await table.json(), table.headers.get('Cache-Control')]).toEqual([{ headers: TABLE.headers, rows: TABLE.rows }, 'no-store']);
  });

  it('are asked for the table only when the server does not have it', async () => {
    expect((await save(chart('a').packed)).status).toBe(424);
    expect(await list()).toEqual([]);
    await save(chart('a').complete);
    expect((await save(chart('b').packed)).status).toBe(200);
    expect(await prisma.dataTable.count()).toBe(1);
  });

  it('are deleted together, unless another chart shows the table', async () => {
    const { complete, tableId } = chart('a');
    await save(complete);
    await save(chart('b').packed);
    await DELETE(request('DELETE'), at('a'));
    expect((await readTable(tableId)).status).toBe(200);
    await DELETE(request('DELETE'), at('b'));
    expect((await readTable(tableId)).status).toBe(404);
  });

  it('leave no old table behind when the chart gets another one, for example without names', async () => {
    const old = chart('a');
    await save(old.complete);
    const next = chart('a', { dataSnapshot: { ...TABLE, rows: [['SUBJECT_001', 1]] }, updatedAt: '2026-01-01T11:00:00.000Z' });
    expect((await save(next.complete)).status).toBe(200);
    expect([(await readTable(old.tableId)).status, (await readTable(next.tableId)).status]).toEqual([404, 200]);
  });

  it('keep every character, also those that a database can refuse', async () => {
    const { complete, tableId } = chart('a', { dataSnapshot: { ...TABLE, rows: [['a\u0000b "quoted" µ', 1e-300]] } });
    expect((await save(complete)).status).toBe(200);
    expect((await (await readTable(tableId)).json()).rows).toEqual([['a\u0000b "quoted" µ', 1e-300]]);
  });

  it('are refused when the table does not fit its checksum', async () => {
    const { complete } = chart('a');
    expect((await save({ ...complete, table: { ...complete.table, rows: [['TP53', 0.02]] } })).status).toBe(400);
    expect(await prisma.dataTable.count()).toBe(0);
  });
});

describe('only the owner', () => {
  beforeEach(async () => { await save(chart('a').complete); });

  it.each([['a guest', null, 401], ['another user', 'mallory', 404]])('and not %s can read or delete a chart or its table', async (_who, user, status) => {
    signInAs(user);
    const answers = [await GET(request('GET'), at('a')), await DELETE(request('DELETE'), at('a')), await readTable(chart('a').tableId)];
    expect(answers.map((answer) => answer.status)).toEqual([status, status, status]);
    expect(await prisma.figure.count()).toBe(1);
  });

  it('can replace a chart by its id', async () => {
    signInAs('mallory');
    expect((await save(chart('a', { title: 'stolen', updatedAt: '2027-01-01T00:00:00.000Z' }).complete)).status).toBe(404);
    expect((await prisma.figure.findUniqueOrThrow({ where: { id: 'a' } })).title).toBe('a');
  });

  it('has a table, and another user who guesses its id does not learn that', async () => {
    signInAs('mallory');
    expect((await save(chart('m').packed)).status).toBe(424);
    expect((await save(chart('m').complete)).status).toBe(200);
    expect(await prisma.dataTable.count()).toBe(2);
  });
});

describe('the later change wins', () => {
  it('also when the older one arrives last, and the browser hears about it', async () => {
    await save(chart('a', { title: 'new', updatedAt: '2026-01-01T12:00:00.000Z' }).complete);
    const late = await save(chart('a', { title: 'old', updatedAt: '2026-01-01T11:00:00.000Z' }).packed);
    expect((await late.json()).figure).toMatchObject({ title: 'new', updatedAt: '2026-01-01T12:00:00.000Z' });
    expect(await list()).toMatchObject([{ title: 'new' }]);
  });

  it('when it arrives last', async () => {
    await save(chart('a').complete);
    await save(chart('a', { title: 'new', updatedAt: '2026-01-01T10:00:00.001Z' }).packed);
    expect(await list()).toMatchObject([{ title: 'new' }]);
  });
});

describe('a request', () => {
  it('of a guest is refused before it is read', async () => {
    signInAs(null);
    const body = new ReadableStream({ pull: () => { throw new Error('This was read'); } }, { highWaterMark: 0 });
    const sent = new NextRequest('http://localhost/api/figures', { method: 'POST', body, duplex: 'half' } as ConstructorParameters<typeof NextRequest>[1]);
    expect((await POST(sent)).status).toBe(401);
  });

  it.each([['a wrong field', { title: 42 }], ['a list', []], ['no time', { ...chart('a').complete, updatedAt: undefined }], ['no checksum', { ...chart('a').complete, tableId: 'x' }]])(
    'with %s is refused', async (_what, body) => {
      expect((await save(body)).status).toBe(400);
    });

  it('above the size limit is refused', async () => {
    expect((await save({ title: 'x'.repeat(MAX_FIGURE_BYTES) })).status).toBe(413);
  });

  it('measures the size itself, because a request does not have to tell its length', async () => {
    const part = new TextEncoder().encode('x'.repeat(1024 * 1024));
    let sent = 0;
    const body = new ReadableStream({ pull: (controller) => { sent += 1; controller.enqueue(part); } });
    const endless = new NextRequest('http://localhost/api/figures', { method: 'POST', body, duplex: 'half' } as ConstructorParameters<typeof NextRequest>[1]);
    expect((await POST(endless)).status).toBe(413);
    expect(sent).toBeLessThan(10);
  });

  it('is refused when the user has not decided about personal data', async () => {
    expect((await save(chart('a', { dataSnapshot: { ...TABLE, isPersonalDataReviewed: undefined } }).complete)).status).toBe(422);
    expect(await prisma.dataTable.count()).toBe(0);
  });

  it('that names another account is refused, for saving and for deleting', async () => {
    await save(chart('a').complete);
    expect((await save(chart('b').packed, 'mallory')).status).toBe(409);
    expect((await DELETE(request('DELETE', undefined, 'mallory'), at('a'))).status).toBe(409);
    expect((await save(chart('b').packed, 'alice')).status).toBe(200);
  });

  it('is counted for each user, with more room for tables, and starts again after a minute', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime('2030-01-01T10:00:00Z');
    const count = async () => (await GET(request('GET'), at('none'))).status;
    for (let i = 0; i < REQUESTS_PER_MINUTE.work; i += 1) await count();
    const refused = await GET(request('GET'), at('none'));
    expect([refused.status, refused.headers.get('Retry-After')]).toEqual([429, '60']);
    expect((await save(chart('a').complete)).status).toBe(429);
    expect((await readTable('none')).status).toBe(404);

    signInAs('mallory');
    expect(await count()).toBe(404);
    signInAs('alice');
    vi.setSystemTime('2030-01-01T10:01:00Z');
    expect(await count()).toBe(404);
    // The clock of a server can be set back.
    for (let i = 0; i < REQUESTS_PER_MINUTE.work; i += 1) await count();
    vi.setSystemTime('2030-01-01T09:00:00Z');
    expect(await count()).toBe(404);
  });
});

it('tells the browser whose figures these are, so that it can sort out its own copies', async () => {
  expect(await (await listFigures(request('GET'))).json()).toEqual({ userId: 'alice', figures: [] });
  signInAs(null);
  expect((await listFigures(request('GET'))).status).toBe(401);
  signIn.isSignInAvailable = false;
  expect(await (await listFigures(request('GET'))).json()).toEqual({ userId: null, figures: [] });
  signIn.isSignInAvailable = true;
});

// The last test, because the database of this file stays broken after it.
it('reports a database failure instead of pretending the user has no figures', async () => {
  vi.spyOn(prisma.figure, 'findMany').mockRejectedValue(new Error('database is down'));
  expect((await listFigures(request('GET'))).status).toBe(500);
});
