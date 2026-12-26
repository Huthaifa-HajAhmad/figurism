import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FORGET_WORK } from '@/lib/figures/account-work';
import { getPageAccount, rememberUserId } from '@/lib/storage/current-user';
import { figureCopies } from '@/lib/figures/local-copies';
import { splitFigure } from '@/lib/figures/table-content';
import { openPaper, paperWith, savedChart, storedPapers } from '@/test/papers';

const nextAuth = vi.hoisted(() => ({ useSession: vi.fn() }));
vi.mock('next-auth/react', () => nextAuth);
const page = vi.hoisted(() => ({ reloadPage: vi.fn(), openLoginPage: vi.fn() }));
vi.mock('../open-login-page', () => page);

import { AccountWatch } from '../AccountWatch';
import { announceSignOut } from '../sign-out-channel';

const forget = vi.fn();
const signedIn = (id: string | null) => nextAuth.useSession.mockReturnValue({ data: id && { user: { id } } });

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  rememberUserId(undefined);
  window.addEventListener(FORGET_WORK, forget);
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 500 })));
});
afterEach(() => {
  cleanup();
  window.removeEventListener(FORGET_WORK, forget);
  vi.unstubAllGlobals();
});

/** Ann changes the title of her paper, and the pause before the automatic saving is not over yet. */
async function changePaperOfAnn() {
  signedIn('ann');
  const { rerender } = render(<AccountWatch />);
  await openPaper(paperWith());
  fireEvent.change(screen.getByLabelText('Title of the paper'), { target: { value: 'Last change' } });
  return () => rerender(<AccountWatch />);
}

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

it('also does so when only an answer of the server names the other person', () => {
  signedIn('ann');
  render(<AccountWatch />);
  rememberUserId('bob');
  rememberUserId('bob');
  expect(page.reloadPage).toHaveBeenCalledTimes(1);
});

it('keeps the last change for its owner before the page loads again', async () => {
  const update = await changePaperOfAnn();
  signedIn('bob');
  update();
  expect(storedPapers()[0]).toMatchObject({ title: 'Last change', owner: 'ann' });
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

it('forgets the work when the user signs out in another tab', async () => {
  await changePaperOfAnn();
  localStorage.clear();
  announceSignOut('ann');
  await waitFor(() => expect(page.openLoginPage).toHaveBeenCalledTimes(1));
  window.dispatchEvent(new Event('pagehide'));
  cleanup();
  expect(JSON.stringify(localStorage)).not.toContain('Last change');
});

it('stays open when somebody else signs out in another tab', async () => {
  signedIn('ann');
  render(<AccountWatch />);
  announceSignOut('bob');
  announceSignOut('ann');
  await waitFor(() => expect(page.openLoginPage).toHaveBeenCalled());
  // Only the second message was about this page.
  expect(forget).toHaveBeenCalledTimes(1);
});

it('loads again when the Back button brings back a page of an account from memory', () => {
  const goBack = (persisted: boolean) => window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted }));
  signedIn(null);
  const { rerender } = render(<AccountWatch />);
  goBack(true);
  signedIn('ann');
  rerender(<AccountWatch />);
  goBack(false);
  expect(page.reloadPage).not.toHaveBeenCalled();
  goBack(true);
  expect(page.reloadPage).toHaveBeenCalledTimes(1);
});

describe('a page that never heard who is signed in, for example because it was offline', () => {
  const keepCopies = () => {
    figureCopies.write(splitFigure(savedChart('of-ann')), { owner: 'ann', isUploaded: true });
    figureCopies.write(splitFigure(savedChart('of-guest')), {});
    signedIn(null);
    render(<AccountWatch />);
  };

  it('also forgets the work of a user who signs out in another tab', async () => {
    keepCopies();
    announceSignOut('ann');
    await waitFor(() => expect(page.openLoginPage).toHaveBeenCalledTimes(1));
    expect(figureCopies.read().map(({ id }) => id)).toEqual(['of-guest']);
    expect(forget).toHaveBeenCalledTimes(1);
  });

  it('does not store the last change again, because the owner of the work is not known any more', async () => {
    signedIn(null);
    render(<AccountWatch />);
    await openPaper(paperWith());
    fireEvent.change(screen.getByLabelText('Title of the paper'), { target: { value: 'Last change' } });
    // The other tab removes the copies of the account before this page hears about it.
    localStorage.clear();
    announceSignOut('ann');
    await waitFor(() => expect(page.openLoginPage).toHaveBeenCalledTimes(1));
    window.dispatchEvent(new Event('pagehide'));
    cleanup();
    expect(JSON.stringify(localStorage)).not.toContain('Last change');
  });

  it('stays open when the server said that nobody is signed in', async () => {
    keepCopies();
    rememberUserId(null);
    announceSignOut('ann');
    await new Promise((resolve) => { setTimeout(resolve, 50); });
    expect(forget).not.toHaveBeenCalled();
    expect(page.openLoginPage).not.toHaveBeenCalled();
  });
});
