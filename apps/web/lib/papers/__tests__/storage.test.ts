import { beforeEach, describe, expect, it, vi } from 'vitest';
import { rememberUserId } from '@/lib/storage/current-user';
import { createPaper } from '../paper';
import { listUnsavedWork, removeAccountCopies } from '@/lib/figures/account-work';
import { getPaper, getPapers, savePaper } from '../storage';

beforeEach(() => {
  rememberUserId(undefined);
  localStorage.clear();
  vi.unstubAllGlobals();
});

it('is in the browser at once, before the server answers', async () => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
  void savePaper(createPaper('Fast', 'gim'));
  expect(localStorage.getItem('figurism_papers_v1')).toContain('Fast');
});

it('keeps a change that the user made while the server stored the version before', async () => {
  let answer: (response: Response) => void = () => {};
  const requests: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async (address: string) => {
    requests.push(address);
    if (address === '/api/auth/session') return new Response(JSON.stringify({ user: { id: 'u' } }));
    return new Promise<Response>((resolve) => { answer = resolve; });
  }));
  const paper = createPaper('First', 'gim');
  const first = savePaper(paper);
  await vi.waitFor(() => expect(requests).toContain('/api/papers'));
  const answerFirst = answer;
  await new Promise((resolve) => setTimeout(resolve, 5));
  void savePaper({ ...paper, title: 'Second' });
  answerFirst(new Response(JSON.stringify({ persisted: true, paper })));
  expect((await first).place).toBe('account');
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 500 })));
  expect((await getPaper(paper.id))?.title).toBe('Second');
});

it.each([
  ['a copy in this browser', true],
  ['a copy only on the server', false],
])('keeps a new change when the clock of this computer is behind the clock of the server, with %s', async (_, isHere) => {
  const paper = createPaper('From the server', 'gim');
  const stored = { ...paper, updatedAt: '2099-01-01T00:00:00.000Z' };
  if (isHere) localStorage.setItem('figurism_papers_v1', JSON.stringify([stored]));
  vi.stubGlobal('fetch', vi.fn(async (address: string) =>
    address === `/api/papers/${paper.id}` ? new Response(JSON.stringify({ paper: stored })) : new Response('{}', { status: 500 })
  ));
  await savePaper({ ...stored, title: 'Changed here' });
  expect((await getPaper(paper.id))?.title).toBe('Changed here');
});

describe('the papers of an account', () => {
  let user: string | null;
  let onServer: Map<string, unknown>;
  const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  beforeEach(() => {
    user = 'ann';
    onServer = new Map();
    vi.stubGlobal('fetch', vi.fn(async (address: string, options: RequestInit = {}) => {
      if (address === '/api/auth/session') return answer(user && { user: { id: user } });
      if (!user) return answer({}, 401);
      if (options.method === 'POST') {
        const paper = JSON.parse(options.body as string);
        onServer.set(paper.id, paper);
        return answer({ paper, persisted: true });
      }
      if (address === '/api/papers') return answer({ papers: [...onServer.values()], userId: user });
      const paper = onServer.get(address.replace('/api/papers/', ''));
      return answer({ paper }, paper ? 200 : 404);
    }));
  });
  const titles = async () => (await getPapers()).items.map(({ title }) => title);

  it('leave the browser when the user signs out, and are not shown to the next user', async () => {
    await savePaper(createPaper('Of Ann', 'gim'));
    onServer.clear();
    user = null;
    expect(await titles()).toEqual([]);
    removeAccountCopies('ann');
    expect(localStorage.getItem('figurism_papers_v1')).not.toContain('Of Ann');
  });

  it('do not come back after they were deleted on another computer', async () => {
    const paper = createPaper('Deleted elsewhere', 'gim');
    await savePaper(paper);
    onServer.clear();
    expect(await getPaper(paper.id)).toBeNull();
    expect(await titles()).toEqual([]);
  });

  it('are named before signing out when the server never got them', async () => {
    await savePaper(createPaper('Uploaded', 'gim'));
    const online = globalThis.fetch;
    vi.stubGlobal('fetch', vi.fn(async (address: string) => (address === '/api/papers' ? answer({}, 500) : online(address))));
    await savePaper(createPaper('Only here', 'gim'));
    expect(listUnsavedWork('ann').map(({ title }) => title)).toEqual(['Only here']);
  });
});
