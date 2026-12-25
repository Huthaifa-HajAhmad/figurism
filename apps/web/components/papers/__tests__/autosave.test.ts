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
