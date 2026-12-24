import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { REST, useDrawing } from '../useDrawing';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const read = vi.fn();
const canvasRef = { current: document.createElement('div') };
const rest = () => act(() => vi.advanceTimersByTimeAsync(REST));

it('reads the drawing once after many changes', async () => {
  renderHook(() => useDrawing(canvasRef, read, { figure: canvasRef }));
  await rest();
  expect(read).toHaveBeenCalledTimes(1);
  for (let step = 0; step < 5; step++) {
    canvasRef.current.append('part');
    await act(() => vi.advanceTimersByTimeAsync(REST / 2));
  }
  expect(read).toHaveBeenCalledTimes(1);
  await rest();
  expect(read).toHaveBeenCalledTimes(2);
});

it('also reads again when the figure changes and no part of the drawing comes or goes', async () => {
  read.mockClear();
  const { rerender } = renderHook((figure: object) => useDrawing(canvasRef, read, { figure }), { initialProps: { title: 'A' } });
  await rest();
  rerender({ title: 'B' });
  await rest();
  expect(read).toHaveBeenCalledTimes(2);
});
