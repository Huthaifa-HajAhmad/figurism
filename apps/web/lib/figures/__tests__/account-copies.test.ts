import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listUnsavedFigures, removeAccountCopies } from '../local-copies';
import { deleteFigure, duplicateFigure, getFigureById, getSavedFigures, saveFigure } from '../storage';
import type { SavedFigure } from '../types';

const figure = (id: string): SavedFigure => ({
  id, title: id, templateId: 'bar-chart', journalPreset: 'ajhg',
  createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
  dataSnapshot: { headers: [], rows: [], isPersonalDataReviewed: true },
  editorState: { columnMappings: {}, styles: {}, zoom: 100 },
});

/** A small stand-in for the server. It lives longer than one computer. */
let onServer: Map<string, SavedFigure>;
let user: string | null;
let saveStatus: number;

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

async function server(url: string, options: RequestInit = {}): Promise<Response> {
  const id = url.replace('/api/figures/', '');
  if (url === '/api/auth/session') return answer(user && { user: { id: user } });
  if (url === '/api/figures' && options.method === 'POST') {
    if (saveStatus !== 200) return answer({}, saveStatus);
    const stored = JSON.parse(options.body as string);
    onServer.set(stored.id, stored);
    return answer({ figure: stored, persisted: true });
  }
  if (url === '/api/figures') return answer({ figures: user === 'ann' ? [...onServer.values()] : [], userId: user });
  if (!user) return answer({}, 401);
  if (user !== 'ann' || !onServer.has(id)) return answer({}, 404);
  if (options.method === 'DELETE') onServer.delete(id);
  return answer({ figure: onServer.get(id) });
}

const shownIds = async () => (await getSavedFigures()).figures.map(({ id }) => id).sort();

beforeEach(() => {
  localStorage.clear();
  onServer = new Map();
  user = 'ann';
  saveStatus = 200;
  vi.stubGlobal('fetch', vi.fn(server));
});

describe('a figure that was deleted on another computer', () => {
  it('does not appear again in the list, and its copy leaves this browser', async () => {
    await saveFigure(figure('a'));
    onServer.delete('a');
    expect(await shownIds()).toEqual([]);
    expect(JSON.stringify(localStorage)).not.toContain('bar-chart');
  });

  it('cannot be opened with its address', async () => {
    await saveFigure(figure('a'));
    onServer.delete('a');
    expect(await getFigureById('a')).toBeNull();
  });

  it('is not confused with work that the server never got', async () => {
    saveStatus = 500;
    await saveFigure(figure('a'));
    expect(await shownIds()).toEqual(['a']);
    expect((await getFigureById('a'))?.id).toBe('a');
  });

  it('stays when it was changed here and the server did not get the change', async () => {
    await saveFigure(figure('a'));
    saveStatus = 500;
    await saveFigure({ ...figure('a'), title: 'changed here' });
    onServer.delete('a');
    expect(await shownIds()).toEqual(['a']);
  });
});

describe('the copies in this browser', () => {
  it('are removed after signing out, but the figures of a guest stay', async () => {
    user = null;
    await saveFigure(figure('of-guest'));
    user = 'ann';
    await saveFigure(figure('of-ann'));
    removeAccountCopies('ann');
    user = null;
    expect(await shownIds()).toEqual(['of-guest']);
  });

  it('that are not in the account yet can be listed, so that the user is asked first', async () => {
    await saveFigure(figure('uploaded'));
    saveStatus = 500;
    await saveFigure(figure('not-uploaded'));
    await saveFigure({ ...figure('undecided'), dataSnapshot: { headers: ['email'], rows: [] } });
    expect(listUnsavedFigures('ann').map(({ id }) => id).sort()).toEqual(['not-uploaded', 'undecided']);
    expect(listUnsavedFigures('bob')).toEqual([]);
  });

  it.each([['another user', 'bob'], ['a guest', null]])('are not shown to %s when the session ended without signing out', async (_who, next) => {
    saveStatus = 500;
    await saveFigure(figure('a'));
    user = next;
    expect(await shownIds()).toEqual([]);
    expect(await getFigureById('a')).toBeNull();
    user = 'ann';
    expect(await shownIds()).toEqual(['a']);
  });

  it('are all shown when the server does not answer', async () => {
    await saveFigure(figure('a'));
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); }));
    expect(await shownIds()).toEqual(['a']);
    expect((await getFigureById('a'))?.id).toBe('a');
  });

  it('that a user duplicates count as uploaded only when the server has the new one', async () => {
    await saveFigure(figure('a'));
    saveStatus = 500;
    const copy = await duplicateFigure('a');
    expect(listUnsavedFigures('ann').map(({ id }) => id)).toEqual([copy!.id]);
  });

  it('are deleted together with the figure on the server', async () => {
    await saveFigure(figure('a'));
    await deleteFigure('a');
    expect(onServer.size).toBe(0);
    expect(await shownIds()).toEqual([]);
  });
});

it('says when a figure is too large for the account, and keeps it in this browser', async () => {
  saveStatus = 413;
  expect((await saveFigure(figure('a'))).place).toBe('too-large');
  expect(listUnsavedFigures('ann')).toHaveLength(1);
});
