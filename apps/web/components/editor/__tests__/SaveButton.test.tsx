import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SaveButton } from '../SaveButton';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

const save = async () => {
  const page = render(<SaveButton onSave={async () => 'browser'} disabled={false} />);
  await act(async () => { fireEvent.click(screen.getByRole('button')); });
  return page;
};

it('says for a moment where the figure was saved', async () => {
  await save();
  expect(screen.getByRole('button').textContent).toBe('Saved in this browser');
  act(() => { vi.advanceTimersByTime(2500); });
  expect(screen.getByRole('button').textContent).toBe('Save Figure');
});

it('leaves no timer behind when the page closes', async () => {
  const { unmount } = await save();
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});
