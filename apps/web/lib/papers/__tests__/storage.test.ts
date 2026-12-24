import { beforeEach, expect, it, vi } from 'vitest';
import { createPaper } from '../paper';
import { getPaper, savePaper } from '../storage';

beforeEach(() => {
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
