import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { askToKeepWork } from '../keep-storage';

const useStorage = (storage: object | undefined) => vi.stubGlobal('navigator', { storage });

beforeEach(() => localStorage.clear());
afterEach(() => { vi.unstubAllGlobals(); });

it('gives two questions at the same time the same answer', async () => {
  const persist = vi.fn(async () => true);
  useStorage({ persist, persisted: async () => false });
  expect(await Promise.all([askToKeepWork(), askToKeepWork()])).toEqual([true, true]);
  expect(persist).toHaveBeenCalledTimes(1);
});

it('says nothing when the browser does not know the question', async () => {
  useStorage(undefined);
  expect(await askToKeepWork()).toBeNull();
});
