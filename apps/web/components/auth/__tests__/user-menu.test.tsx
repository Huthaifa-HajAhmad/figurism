import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const nextAuth = vi.hoisted(() => ({ signOut: vi.fn(), useSession: vi.fn() }));
vi.mock('next-auth/react', () => nextAuth);
const page = vi.hoisted(() => ({ openLoginPage: vi.fn(), reloadPage: vi.fn() }));
vi.mock('../open-login-page', () => page);

import UserMenu from '../UserMenu';
import { onSignOut } from '../sign-out-channel';
import { rememberUserId } from '@/lib/storage/current-user';
import { listDrafts, writeDraft } from '@/lib/figures/drafts';
import { figureCopies } from '@/lib/figures/local-copies';
import { splitFigure } from '@/lib/figures/table-content';
import { savedChart } from '@/test/papers';

const copy = (id: string, isUploaded: boolean) =>
  figureCopies.write(splitFigure(savedChart(id, { title: `Figure ${id}` })), { owner: 'ann', isUploaded });
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  // Every test is a new page.
  rememberUserId(undefined);
  nextAuth.useSession.mockReturnValue({ data: { user: { id: 'ann', name: 'Ann' } } });
  nextAuth.signOut.mockResolvedValue({ url: '/login' });
  render(<UserMenu />);
  press(/Ann/);
});
afterEach(cleanup);

it('removes the copies of the account when the user signs out', async () => {
  copy('1', true);
  press('Sign out');
  await waitFor(() => expect(page.openLoginPage).toHaveBeenCalled());
  expect(figureCopies.read()).toEqual([]);
});

it('asks first when figures are only in this browser', async () => {
  copy('1', true);
  copy('2', false);
  press('Sign out');
  expect(screen.getByRole('dialog').textContent).toContain('Figure 2');
  expect(screen.getByRole('dialog').textContent).not.toContain('Figure 1');
  expect(nextAuth.signOut).not.toHaveBeenCalled();
  press('Stay signed in');
  expect(figureCopies.read()).toHaveLength(2);

  press(/Ann/);
  press('Sign out');
  press('Delete and sign out');
  await waitFor(() => expect(page.openLoginPage).toHaveBeenCalled());
  expect(figureCopies.read()).toEqual([]);
});

it('keeps the copies when signing out does not work', async () => {
  copy('1', true);
  nextAuth.signOut.mockRejectedValue(new TypeError('offline'));
  press('Sign out');
  expect((await screen.findByRole('alert')).textContent).toMatch(/still signed in/i);
  expect(figureCopies.read()).toHaveLength(1);
});

it('deletes the account only after a second question', async () => {
  const fetchMock = vi.fn(async () => new Response('{}'));
  vi.stubGlobal('fetch', fetchMock);
  copy('1', false);
  press('Delete account');
  expect(fetchMock).not.toHaveBeenCalled();
  press('Delete account and all my work');
  await waitFor(() => expect(page.openLoginPage).toHaveBeenCalled());
  expect(fetchMock).toHaveBeenCalledWith('/api/account', expect.objectContaining({ method: 'DELETE', headers: { 'x-figurism-account': 'ann' } }));
  expect(nextAuth.signOut).toHaveBeenCalled();
  expect(figureCopies.read()).toEqual([]);
});

it('says when the account could not be deleted', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 500 })));
  copy('1', true);
  press('Delete account');
  press('Delete account and all my work');
  expect((await screen.findByRole('alert')).textContent).toMatch(/could not be deleted/i);
  expect(nextAuth.signOut).not.toHaveBeenCalled();
  expect(figureCopies.read()).toHaveLength(1);
});

it('treats unsaved changes like figures that are only in this browser', async () => {
  copy('1', true);
  writeDraft({ ...savedChart('1', { title: 'Changed figure' }), owner: 'ann' });
  // A guest worked here before Ann signed in.
  rememberUserId(undefined);
  writeDraft(savedChart('2', { title: 'Of a guest' }));
  press('Sign out');
  expect(screen.getByRole('dialog').textContent).toContain('Changed figure');
  expect(screen.getByRole('dialog').textContent).not.toContain('Of a guest');
  press('Delete and sign out');
  await waitFor(() => expect(page.openLoginPage).toHaveBeenCalled());
  expect(listDrafts().map(({ id }) => id)).toEqual(['2']);
});

it('removes the copies of a deleted account, also when signing out fails', async () => {
  copy('1', true);
  const heard = vi.fn();
  const stopListening = onSignOut(heard);
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}')));
  nextAuth.signOut.mockRejectedValue(new Error('offline'));
  press('Delete account');
  press('Delete account and all my work');
  expect((await screen.findByRole('alert')).textContent).toMatch(/account was deleted, but signing out did not work/);
  expect(figureCopies.read()).toEqual([]);
  // The other open tabs still show the work, and would write it again.
  await waitFor(() => expect(heard).toHaveBeenCalledWith('ann'));
  stopListening();
  vi.unstubAllGlobals();
});
