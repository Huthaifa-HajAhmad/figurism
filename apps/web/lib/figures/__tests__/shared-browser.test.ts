import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getUserId, rememberUserId } from '@/lib/storage/current-user';
import { createPaper } from '@/lib/papers/paper';
import { savePaper } from '@/lib/papers/storage';
import { forgetAccount, listUnsavedWork } from '../account-work';
import { listDrafts, writeDraft } from '../drafts';
import { getSavedFigures, saveFigure } from '../storage';
import type { SavedFigure } from '../types';

const figure = (id: string): SavedFigure => ({
  id, title: id, templateId: 'bar-chart', journalPreset: 'ajhg',
  createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
  dataSnapshot: { headers: [], rows: [], isPersonalDataReviewed: true },
  editorState: { columnMappings: {}, styles: {}, zoom: 100 },
});

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

/** Everything that the page sent to be saved, with the account that it named. */
let sent: { account: string | null; url: string }[];
/** The answer to "who is signed in?". */
let session: () => Response;

beforeEach(() => {
  localStorage.clear();
  rememberUserId(undefined);
  sent = [];
  session = () => answer({ user: { id: 'ann' } });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.stubGlobal('fetch', vi.fn(async (url: string, options: RequestInit = {}) => {
    if (url === '/api/auth/session') return session();
    if (options.method !== 'POST') return answer({}, 500);
    sent.push({ url, account: new Headers(options.headers).get('x-figurism-account') });
    return answer({ error: 'Another account is signed in' }, 409);
  }));
});

describe('work that is sent to the server', () => {
  it('names its account, because another person can sign in before it arrives', async () => {
    expect((await saveFigure(figure('a'))).place).toBe('browser');
    await savePaper(createPaper('Paper', 'ajhg'));
    expect(sent).toEqual([{ url: '/api/figures', account: 'ann' }, { url: '/api/papers', account: 'ann' }]);
    expect(listUnsavedWork('ann')).toHaveLength(2);
  });

  it('names its account also when the server cannot say who is signed in now', async () => {
    rememberUserId('ann');
    session = () => answer({}, 500);
    await saveFigure(figure('a'));
    expect(sent.map(({ account }) => account)).toEqual(['ann']);
  });
});

describe('a page whose user signed out', () => {
  it('stores and sends nothing any more', async () => {
    rememberUserId('ann');
    await forgetAccount('ann');
    await expect(saveFigure(figure('a'))).rejects.toThrow('removed from this browser');
    await expect(savePaper(createPaper('Paper', 'ajhg'))).rejects.toThrow('removed from this browser');
    expect(writeDraft(figure('b'))).toBe(false);
    expect(sent).toEqual([]);
    expect(JSON.stringify(localStorage)).not.toContain('ajhg');
  });

  it('does not send a running save, also when the browser had no space for a copy', async () => {
    rememberUserId('ann');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
    const saving = saveFigure(figure('a'));
    void forgetAccount('ann');
    full.mockRestore();
    await expect(saving).rejects.toThrow('removed from this browser');
    expect(sent).toEqual([]);
  });
});

it('shows unsaved changes together with the figures when nobody can say who is signed in', async () => {
  rememberUserId('ann');
  await saveFigure(figure('saved'));
  writeDraft(figure('draft'));
  rememberUserId(undefined);
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); }));
  const { figures, drafts } = await getSavedFigures();
  expect([figures, drafts].map((list) => list.map(({ id }) => id))).toEqual([['saved'], ['draft']]);
  expect(listDrafts()).toHaveLength(1);
});

it('tells the page when the server names another account', async () => {
  const changed = vi.fn();
  window.addEventListener('figurism:account-changed', changed);
  await getUserId();
  session = () => answer(null);
  await getUserId();
  expect(changed).not.toHaveBeenCalled();
  session = () => answer({ user: { id: 'bob' } });
  await getUserId();
  expect(changed).toHaveBeenCalledTimes(1);
  window.removeEventListener('figurism:account-changed', changed);
});
