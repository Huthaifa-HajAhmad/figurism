import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { rememberUserId } from '@/lib/storage/current-user';
import { ForgottenError } from '@/lib/storage/synced-list';
import { listDrafts } from '@/lib/figures/drafts';
import type { SavedFigure } from '@/lib/figures/types';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import EditorClient from '../EditorClient';
import { AccountWatch } from '@/components/auth/AccountWatch';
import UserMenu from '@/components/auth/UserMenu';

const session = vi.hoisted(() => ({ signOut: vi.fn(), useSession: vi.fn() }));
vi.mock('next-auth/react', () => session);
const login = vi.hoisted(() => ({ openLoginPage: vi.fn(), reloadPage: vi.fn() }));
vi.mock('@/components/auth/open-login-page', () => login);

const storage = vi.hoisted(() => ({
  createFigureId: () => 'fig_new', getFigureById: vi.fn(), getFigureTime: async () => '2026-01-01T10:00:00.000Z', getSavedFigures: async () => ({ figures: [], drafts: [], isComplete: true }), saveFigure: vi.fn(),
}));
vi.mock('@/lib/figures/storage', () => storage);

const saved: SavedFigure = {
  id: 'fig_1', title: 'Saved title', templateId: 'bar-chart', journalPreset: 'ajhg',
  createdAt: '2026-01-01T10:00:00.000Z', updatedAt: '2026-01-01T10:00:00.000Z',
  dataSnapshot: { headers: ['group', 'value'], rows: [['A', 1], ['B', 2]], isPersonalDataReviewed: true, isCut: true },
  editorState: { columnMappings: {}, styles: {}, annotations: [], zoom: 100 },
};

const button = (name: string | RegExp) => screen.getByRole('button', { name }) as HTMLButtonElement;

/** The title in the toolbar. The chart shows it too. */
const findTitle = (title: string) => screen.findByText(title, { selector: 'header *' });

function rename(title: string) {
  fireEvent.click(screen.getByTitle('Click to rename figure'));
  const input = screen.getByPlaceholderText('Figure Title...');
  fireEvent.change(input, { target: { value: title } });
  fireEvent.keyDown(input, { key: 'Enter' });
}

/** True when the browser would ask before it closes the tab. */
const asksBeforeClosing = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('fetch', vi.fn(async () => new Response('null')));
  localStorage.clear();
  rememberUserId(undefined);
  window.history.replaceState(null, '', '/editor');
  useDataStore.setState({ parsedData: null, piiScanResult: null });
  useTemplateStore.setState({ selectedTemplateId: 'bar-chart', columnMappings: {}, figureTitle: 'First title' });
  storage.getFigureById.mockResolvedValue(saved);
  storage.saveFigure.mockImplementation(async (figure) => ({ figure, place: 'browser' }));
});
afterEach(cleanup);

it('signing out asks about new work, also when the server did not say yet who is signed in', async () => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
  session.useSession.mockReturnValue({ data: { user: { id: 'ann', name: 'Ann' } } });
  render(<><AccountWatch /><UserMenu /><EditorClient /></>);
  rename('Secret draft');
  fireEvent.click(button(/Ann/));
  fireEvent.click(button(/sign out/i));
  expect(await screen.findByRole('dialog')).toBeTruthy();
  expect(session.signOut).not.toHaveBeenCalled();
  expect(listDrafts()[0].owner).toBe('ann');
});

it('signing out in the editor removes the last change too, after a question', async () => {
  storage.getFigureById.mockResolvedValue(saved);
  session.useSession.mockReturnValue({ data: { user: { id: 'ann', name: 'Ann' } } });
  session.signOut.mockResolvedValue({ url: '/login' });
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ user: { id: 'ann' }, userId: 'ann' }))));
  login.openLoginPage.mockImplementation(() => {
    expect(asksBeforeClosing()).toBe(false);
    window.dispatchEvent(new Event('pagehide'));
  });
  render(<><AccountWatch /><UserMenu /><EditorClient figureId="fig_1" /></>);
  await findTitle('Saved title');
  await act(async () => {});
  rename('Private cohort');
  fireEvent.click(button(/Ann/));
  fireEvent.click(button('Sign out'));
  expect(screen.getByRole('dialog').textContent).toContain('Private cohort');
  fireEvent.click(button('Delete and sign out'));
  await waitFor(() => expect(login.openLoginPage).toHaveBeenCalled());
  cleanup();
  expect(listDrafts()).toEqual([]);
});

it('a save that ends after signing out in another tab does not bring the draft back', async () => {
  session.useSession.mockReturnValue({ data: { user: { id: 'ann', name: 'Ann' } } });
  render(<EditorClient figureId="fig_1" />);
  await findTitle('Saved title');
  rename('Private cohort');
  const alert = vi.spyOn(window, 'alert').mockImplementation(() => {});
  storage.saveFigure.mockRejectedValue(new ForgottenError());
  fireEvent.click(button(/^save/i));
  await waitFor(() => expect(alert).toHaveBeenCalledWith(expect.stringContaining('removed from this browser')));
  expect(listDrafts()).toEqual([]);
});
