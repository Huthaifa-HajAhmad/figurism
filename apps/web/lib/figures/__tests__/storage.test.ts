import { beforeEach, describe, expect, it, vi } from 'vitest';
import { rememberUserId } from '@/lib/storage/current-user';
import { deleteFigure, getFigureById, getSavedFigures, saveFigure } from '../storage';
import { splitFigure } from '../table-content';
import type { SavedFigure } from '../types';

const figure = (id: string, updatedAt = '2026-01-01T00:00:00.000Z'): SavedFigure => ({
  id,
  title: id,
  templateId: 'bar-chart',
  journalPreset: 'ajhg',
  createdAt: updatedAt,
  updatedAt,
  dataSnapshot: { headers: [], rows: [], isPersonalDataReviewed: true },
  editorState: { columnMappings: {}, styles: {}, zoom: 100 },
});

/** The chart as the server lists it. */
const onServer = (id: string, changes: Partial<SavedFigure> = {}) => ({ ...splitFigure({ ...figure(id), ...changes }), table: undefined });

const respondWith = (status: number, body: unknown = {}) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));

beforeEach(() => {
  rememberUserId(undefined);
  localStorage.clear();
  vi.restoreAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('getSavedFigures', () => {
  it('shows figures that exist only in this browser next to those on the server, newest first', async () => {
    respondWith(401);
    await saveFigure(figure('local_only'));
    respondWith(200, { figures: [onServer('on_server')] });
    expect((await getSavedFigures()).figures.map((f) => f.id)).toEqual(['local_only', 'on_server']);
  });

  it('lists a figure stored in both places once', async () => {
    respondWith(401);
    await saveFigure(figure('same'));
    respondWith(200, { figures: [onServer('same')] });
    expect((await getSavedFigures()).figures).toHaveLength(1);
  });

  it('still lists the figures of this browser when the server fails, and says that the list is incomplete', async () => {
    respondWith(401);
    await saveFigure(figure('local_only'));
    expect((await getSavedFigures()).isComplete).toBe(true);
    respondWith(500);
    const { figures, isComplete } = await getSavedFigures();
    expect(figures.map((f) => f.id)).toEqual(['local_only']);
    expect(isComplete).toBe(false);
  });
});

describe('saveFigure', () => {
  /** Answers the session request, and any other request with the saved figure. */
  const respondAs = (user: { id: string } | null) => {
    const fetchMock = vi.fn<(url: string, options?: RequestInit) => Promise<Response>>(async (url) => {
      const body = url === '/api/auth/session' ? user && { user } : { figures: [], figure: onServer('a'), persisted: true };
      return new Response(JSON.stringify(body));
    });
    vi.stubGlobal('fetch', fetchMock);
    return () => fetchMock.mock.calls.filter(([, options]) => options?.body);
  };

  it('sends no data of a guest over the network', async () => {
    const requestsWithData = respondAs(null);
    await saveFigure(figure('a'));
    expect(requestsWithData()).toEqual([]);
    expect((await getSavedFigures()).figures.map((f) => f.id)).toEqual(['a']);
  });

  it('sends the figure of a signed-in user to the server', async () => {
    const requestsWithData = respondAs({ id: 'user_1' });
    expect((await saveFigure(figure('a'))).place).toBe('account');
    expect(requestsWithData()).toHaveLength(1);
  });

  it('keeps a figure in this browser until the user has decided about personal data', async () => {
    const requestsWithData = respondAs({ id: 'user_1' });
    const undecided = { ...figure('a'), dataSnapshot: { headers: ['email'], rows: [['jane@x.org']] } };
    expect((await saveFigure(undecided)).place).toBe('needs-review');
    expect(requestsWithData()).toEqual([]);
    respondWith(401);
    expect((await getFigureById('a'))?.dataSnapshot.headers).toEqual(['email']);
  });

  it('does not ask a guest, whose figure stays in this browser anyway', async () => {
    respondAs(null);
    const undecided = { ...figure('a'), dataSnapshot: { headers: ['email'], rows: [['jane@x.org']] } };
    expect((await saveFigure(undecided)).place).toBe('browser');
  });

  it('says that the figure is only in this browser when the server did not store it', async () => {
    respondWith(500);
    expect((await saveFigure(figure('a'))).place).toBe('browser');
  });

  it('fails loudly when neither the browser nor the server could store the figure', async () => {
    respondWith(500);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    await expect(saveFigure(figure('too_big'))).rejects.toThrow(/could not be saved/i);
  });

  it('fails loudly when the browser is full and the server did not keep a guest figure', async () => {
    respondWith(200, { figure: onServer('guest'), persisted: false });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    await expect(saveFigure(figure('guest'))).rejects.toThrow(/could not be saved/i);
  });

  it('keeps the first creation date when a figure is saved again', async () => {
    respondWith(401);
    await saveFigure(figure('a', '2026-01-01T00:00:00.000Z'));
    const again = await saveFigure({ ...figure('a'), createdAt: '2026-05-05T00:00:00.000Z' });
    expect(again.figure.createdAt).toBe('2026-01-01T00:00:00.000Z');
  });
});

describe('getFigureById', () => {
  it('opens the newer copy, so that work the server did not store is not lost', async () => {
    respondWith(500);
    await saveFigure({ ...figure('a'), title: 'new' });
    respondWith(200, { figure: onServer('a', { title: 'old' }) });
    expect((await getFigureById('a'))?.title).toBe('new');
  });

  it('opens the version that was changed last, also when the clock of another computer is ahead', async () => {
    const stored = onServer('a', { updatedAt: '2999-01-01T00:00:00.000Z', title: 'saved here' });
    vi.stubGlobal('fetch', vi.fn(async (url: string) =>
      new Response(JSON.stringify(url === '/api/auth/session' ? { user: { id: 'u' } } : { persisted: true, figure: stored }))));
    await saveFigure(figure('a'));
    respondWith(200, { figure: onServer('a', { updatedAt: '2999-01-01T00:00:00.001Z', title: 'edited elsewhere' }) });
    expect((await getFigureById('a'))?.title).toBe('edited elsewhere');
  });

  it('opens the copy of the server when that one is newer', async () => {
    respondWith(500);
    await saveFigure({ ...figure('a'), title: 'old' });
    respondWith(200, { figure: onServer('a', { updatedAt: '2999-01-01T00:00:00.000Z', title: 'new' }) });
    expect((await getFigureById('a'))?.title).toBe('new');
  });
});

describe('deleteFigure', () => {
  it.each([500, 401, 409])('fails loudly when the server answers %i, because the figure is still in the account', async (status) => {
    rememberUserId('ann');
    respondWith(500);
    await saveFigure(figure('a'));
    respondWith(status);
    await expect(deleteFigure('a')).rejects.toThrow(status === 401 ? /signed out.*still in your account/i : /could not be deleted/i);
    respondWith(500);
    expect((await getSavedFigures()).figures).toHaveLength(1);
  });

  it('succeeds when the account does not have the figure', async () => {
    rememberUserId('ann');
    respondWith(404);
    await expect(deleteFigure('a')).resolves.toBeUndefined();
  });

  it('asks no server about a figure of a guest', async () => {
    respondWith(500);
    await saveFigure(figure('a'));
    const request = vi.fn();
    vi.stubGlobal('fetch', request);
    await deleteFigure('a');
    expect(request).not.toHaveBeenCalled();
    respondWith(401);
    expect((await getSavedFigures()).figures).toEqual([]);
  });
});
