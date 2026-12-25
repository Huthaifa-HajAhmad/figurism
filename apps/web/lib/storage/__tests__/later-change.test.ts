import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPaper } from '@/lib/papers/paper';
import { getPaper, paperCopies, savePaper } from '@/lib/papers/storage';
import { createAccountServer, type AccountServer } from '@/test/account-server';
import { askServer } from '../ask-server';
import { rememberUserId } from '../current-user';

let server: AccountServer;
const paper = createPaper('First', 'ajhg');
const titled = (title: string) => ({ ...paper, title });

beforeEach(() => {
  localStorage.clear();
  rememberUserId(undefined);
  server = createAccountServer();
  vi.stubGlobal('fetch', vi.fn(server.respond));
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('the last change of a paper', () => {
  it('has a later time than the version before it, also when that one comes from a clock that is ahead', async () => {
    server.papers.set(paper.id, { ...titled('Elsewhere'), updatedAt: '2100-01-01T00:00:00.000Z' });
    const opened = (await getPaper(paper.id))!;
    await savePaper({ ...opened, title: 'Changed here' });
    expect(server.papers.get(paper.id)).toMatchObject({ title: 'Changed here', updatedAt: '2100-01-01T00:00:00.001Z' });
  });

  it('is not replaced when the answer to an earlier save arrives late', async () => {
    let answer = () => {};
    const isAnswered = new Promise<void>((resolve) => { answer = resolve; });
    vi.stubGlobal('fetch', vi.fn(async (url: string, options: RequestInit = {}) => {
      const response = await server.respond(url, options);
      if (options.method === 'POST' && server.papers.get(paper.id)?.title === 'First') await isAnswered;
      return response;
    }));
    const first = savePaper(titled('First'));
    await vi.waitFor(() => expect(server.papers.size).toBe(1));
    const second = savePaper(titled('Second'));
    answer();
    const { item, version } = await first;
    expect(item.updatedAt).toBe(version);
    expect(paperCopies.find(paper.id)?.title).toBe('Second');
    await second;
    expect((await getPaper(paper.id))?.title).toBe('Second');
  });

  it('tells the page when the server kept a later version of another computer', async () => {
    server.papers.set(paper.id, { ...titled('Elsewhere'), updatedAt: '2100-01-01T00:00:00.000Z' });
    const { item, version } = await savePaper(titled('Old tab'));
    expect(item.title).toBe('Elsewhere');
    expect(item.updatedAt > version).toBe(true);
    expect(paperCopies.find(paper.id)?.title).toBe('Elsewhere');
  });

  // This one never ends its save, so it is the last one that uses this paper.
  it('stays when the page closes before the server answers, however long the upload before it took', async () => {
    await savePaper(titled('First'));
    vi.stubGlobal('fetch', vi.fn((url: string, options: RequestInit = {}) => (options.method === 'POST' ? new Promise(() => {}) : server.respond(url, options))));
    void savePaper(titled('Last'));
    expect(paperCopies.find(paper.id)?.title).toBe('Last');
    vi.stubGlobal('fetch', vi.fn(server.respond));
    expect((await getPaper(paper.id))?.title).toBe('Last');
  });
});

it('a request gives up after some time, so that a lost answer does not stop everything after it', async () => {
  vi.stubGlobal('fetch', (_url: string, { signal }: RequestInit) => new Promise((_, reject) => {
    signal!.addEventListener('abort', () => reject(signal!.reason));
  }));
  await expect(askServer('/api/papers', {}, 0.02)).rejects.toThrow();
});
