import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { createPaper, type Paper } from '@/lib/papers/paper';

const storage = vi.hoisted(() => ({ savePaper: vi.fn(), isWaitingForUpload: () => false }));
vi.mock('@/lib/papers/storage', () => storage);

import { useAutosave } from '../useAutosave';

it('a late answer for the paper before does not make the open paper look changed', async () => {
  const [first, second] = ['First', 'Second'].map((title) => createPaper(title, 'ajhg'));
  second.updatedAt = '2026-02-02T00:00:00.000Z';
  let finish: (answer: unknown) => void = () => {};
  storage.savePaper.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  const { result, rerender } = renderHook(({ paper }: { paper: Paper }) => useAutosave(paper), { initialProps: { paper: first } });
  act(() => result.current.start(second, 'opening'));
  rerender({ paper: second });
  await act(async () => finish({ item: { ...first, updatedAt: '2026-03-03T00:00:00.000Z' }, place: 'account' }));
  expect(result.current.isFromElsewhere(second)).toBe(false);
});

it('a late answer for the paper before does not change what the open paper says about saving', async () => {
  const [first, second] = ['First', 'Second'].map((title) => createPaper(title, 'ajhg'));
  let fail: (reason: Error) => void = () => {};
  storage.savePaper.mockReturnValue(new Promise((_, reject) => { fail = reject; }));
  const { result, rerender } = renderHook(({ paper }: { paper: Paper }) => useAutosave(paper), { initialProps: { paper: first } });
  act(() => result.current.start(second, 'opening'));
  rerender({ paper: second });
  expect(result.current.state).toBeNull();
  await act(async () => fail(new Error('full')));
  expect(result.current.state).toBeNull();

  // The second paper still saves itself.
  storage.savePaper.mockImplementation(async (item: Paper) => ({ item, place: 'browser', version: item.updatedAt }));
  rerender({ paper: { ...second, title: 'Changed' } });
  await vi.waitFor(() => expect(result.current.state).toBe('browser'));
});
