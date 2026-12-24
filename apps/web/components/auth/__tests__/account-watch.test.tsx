import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FORGET_WORK } from '@/lib/figures/account-work';
import { getPageAccount, rememberUserId } from '@/lib/storage/current-user';

const nextAuth = vi.hoisted(() => ({ useSession: vi.fn() }));
vi.mock('next-auth/react', () => nextAuth);
const page = vi.hoisted(() => ({ reloadPage: vi.fn() }));
vi.mock('../open-login-page', () => page);

import { AccountWatch } from '../AccountWatch';

const forget = vi.fn();
const signedIn = (id: string | null) => nextAuth.useSession.mockReturnValue({ data: id && { user: { id } } });

beforeEach(() => {
  vi.clearAllMocks();
  rememberUserId(undefined);
  window.addEventListener(FORGET_WORK, forget);
});
afterEach(() => {
  cleanup();
  window.removeEventListener(FORGET_WORK, forget);
});

it('loads the page again when another person signed in in another tab', () => {
  signedIn('ann');
  const { rerender } = render(<AccountWatch />);
  expect(getPageAccount()).toBe('ann');
  signedIn('bob');
  rerender(<AccountWatch />);
  // The open work of Ann must not be saved any more.
  expect(forget).toHaveBeenCalledTimes(1);
  expect(page.reloadPage).toHaveBeenCalledTimes(1);
});

it('changes nothing when a guest signs in, or when the session of the same person ends and starts again', () => {
  signedIn(null);
  const { rerender } = render(<AccountWatch />);
  for (const user of ['ann', null, 'ann']) {
    signedIn(user);
    rerender(<AccountWatch />);
  }
  expect(getPageAccount()).toBe('ann');
  expect(forget).not.toHaveBeenCalled();
  expect(page.reloadPage).not.toHaveBeenCalled();
});
