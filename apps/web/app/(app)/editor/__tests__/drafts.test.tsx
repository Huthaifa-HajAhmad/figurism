import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listDrafts, readDraft, writeDraft } from '@/lib/figures/drafts';
import type { SavedFigure } from '@/lib/figures/types';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import EditorClient from '../EditorClient';
import UserMenu from '@/components/auth/UserMenu';

const session = vi.hoisted(() => ({ signOut: vi.fn(), useSession: vi.fn() }));
vi.mock('next-auth/react', () => session);
const login = vi.hoisted(() => ({ openLoginPage: vi.fn() }));
vi.mock('@/components/auth/open-login-page', () => login);

const storage = vi.hoisted(() => ({ getFigureById: vi.fn(), saveFigure: vi.fn() }));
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

const openSaved = async () => {
  const page = render(<EditorClient figureId="fig_1" />);
  await findTitle('Saved title');
  return page;
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('fetch', vi.fn(async () => new Response('null')));
  localStorage.clear();
  window.history.replaceState(null, '', '/editor');
  useDataStore.setState({ parsedData: null, piiScanResult: null });
  useTemplateStore.setState({ selectedTemplateId: 'bar-chart', columnMappings: {}, figureTitle: 'First title' });
  storage.getFigureById.mockResolvedValue(saved);
  storage.saveFigure.mockImplementation(async (figure) => ({ figure, place: 'browser' }));
});
afterEach(cleanup);

describe('unsaved work', () => {
  it('is kept under an address that brings a new figure back', async () => {
    const page = render(<EditorClient />);
    expect(listDrafts()).toEqual([]);
    rename('Second title');
    page.unmount();

    const [draft] = listDrafts();
    expect(draft.title).toBe('Second title');
    expect(window.location.pathname).toBe(`/editor/${draft.id}`);
    storage.getFigureById.mockResolvedValue(null);
    render(<EditorClient figureId={draft.id} />);
    expect(await findTitle('Second title')).toBeTruthy();
    expect(screen.queryByText(/could not be found/)).toBeNull();
    expect(screen.getByText('Unsaved changes')).toBeTruthy();
  });

  it('is written shortly after a change, not only when the page closes', async () => {
    await openSaved();
    rename('Second title');
    await waitFor(() => expect(readDraft('fig_1')?.title).toBe('Second title'), { timeout: 3000 });
  });

  it('is shown in place of the saved figure, and can be discarded', async () => {
    writeDraft({ ...saved, title: 'Draft title' });
    render(<EditorClient figureId="fig_1" />);
    expect(await findTitle('Draft title')).toBeTruthy();
    vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    fireEvent.click(button('Discard my changes'));
    expect(await findTitle('Draft title')).toBeTruthy();
    fireEvent.click(button('Discard my changes'));
    expect(await findTitle('Saved title')).toBeTruthy();
    expect(readDraft('fig_1')).toBeNull();
    expect(asksBeforeClosing()).toBe(false);
  });

  it('is gone after saving, and after going back to the saved figure with undo', async () => {
    await openSaved();
    expect(asksBeforeClosing()).toBe(false);
    rename('Second title');
    expect(asksBeforeClosing()).toBe(true);
    await waitFor(() => expect(readDraft('fig_1')).not.toBeNull(), { timeout: 3000 });
    fireEvent.click(button('Undo'));
    expect(readDraft('fig_1')).toBeNull();
    expect(asksBeforeClosing()).toBe(false);

    fireEvent.click(button('Redo'));
    fireEvent.click(button('Save Figure'));
    await waitFor(() => expect(asksBeforeClosing()).toBe(false));
    expect(listDrafts()).toEqual([]);
    expect(screen.queryByText('Unsaved changes')).toBeNull();
  });

  it('stays when saving fails', async () => {
    vi.spyOn(window, 'alert').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    storage.saveFigure.mockRejectedValue(new Error('The browser storage is full'));
    await openSaved();
    rename('Second title');
    fireEvent.click(button('Save Figure'));
    await waitFor(() => expect(window.alert).toHaveBeenCalled());
    expect(readDraft('fig_1')?.title).toBe('Second title');
    expect(asksBeforeClosing()).toBe(true);
  });

  it('includes a decision about personal data', async () => {
    storage.getFigureById.mockResolvedValue({
      ...saved, dataSnapshot: { headers: ['patient_name', 'value'], rows: [['John Smith', 1], ['Mary Jones', 2]] },
    });
    await openSaved();
    useDataStore.getState().applyPiiStripping();
    await waitFor(() => expect(readDraft('fig_1')).not.toBeNull(), { timeout: 3000 });
    expect(JSON.stringify(readDraft('fig_1'))).not.toContain('John Smith');
  });

  it('is not made from the page while the saved figure still loads', async () => {
    storage.getFigureById.mockReturnValue(new Promise(() => {}));
    const page = render(<EditorClient figureId="fig_1" />);
    expect(button('Save Figure').disabled).toBe(true);
    rename('Too early');
    page.unmount();
    expect(listDrafts()).toEqual([]);
  });

  it('says so when the browser has no space for it', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await openSaved();
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
    rename('Second title');
    expect(await screen.findByText(/no space to keep them/, undefined, { timeout: 3000 })).toBeTruthy();
    full.mockRestore();
  });
});

describe('a link that leaves the editor', () => {
  const follow = (attributes: Partial<HTMLAnchorElement> = {}) => {
    const link = Object.assign(document.createElement('a'), { href: '/dashboard' }, attributes);
    document.body.append(link);
    const isFollowed = fireEvent.click(link);
    link.remove();
    return isFollowed;
  };

  it('asks only when there are unsaved changes', async () => {
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await openSaved();
    expect(follow()).toBe(true);
    rename('Second title');
    expect(follow()).toBe(false);
    expect(ask).toHaveBeenCalledTimes(1);
    ask.mockReturnValue(true);
    expect(follow()).toBe(true);
  });

  it('does not ask for downloads and new tabs', async () => {
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await openSaved();
    rename('Second title');
    follow({ download: 'figure.svg' });
    follow({ target: '_blank' });
    expect(ask).not.toHaveBeenCalled();
  });
});

it('a saved figure of a cut file still says so when it is opened again', async () => {
  await openSaved();
  expect(useDataStore.getState().parsedData?.isCut).toBe(true);
});

describe('a draft while the user saves', () => {
  const slowSave = () => {
    let fail: (error: Error) => void;
    storage.saveFigure.mockReturnValue(new Promise((_resolve, reject) => { fail = reject; }));
    return () => fail(new Error('The browser storage is full'));
  };
  const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  it('does not take the space that the save needs', async () => {
    slowSave();
    await openSaved();
    rename('Version 1');
    fireEvent.click(button('Save Figure'));
    await pause(700);
    expect(readDraft('fig_1')).toBeNull();
  });

  it('keeps the newest version when the save fails', async () => {
    vi.spyOn(window, 'alert').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const fail = slowSave();
    const page = await openSaved();
    rename('Version 1');
    fireEvent.click(button('Save Figure'));
    rename('Version 2');
    await waitFor(() => expect(readDraft('fig_1')?.title).toBe('Version 2'), { timeout: 3000 });
    fail();
    await waitFor(() => expect(window.alert).toHaveBeenCalled());
    page.unmount();
    expect(readDraft('fig_1')?.title).toBe('Version 2');
  });
});

describe('the address and the time of a draft', () => {
  it('do not change the address of the page that follows the editor', async () => {
    window.history.replaceState(null, '', '/editor/fig_1');
    const page = await openSaved();
    rename('Quick change');
    window.history.replaceState(null, '', '/dashboard');
    page.unmount();
    expect(window.location.pathname).toBe('/dashboard');
    expect(readDraft('fig_1')?.title).toBe('Quick change');
  });

  it('go back to a new figure when the user takes back every change', async () => {
    render(<EditorClient />);
    rename('Second title');
    await waitFor(() => expect(window.location.pathname).not.toBe('/editor'), { timeout: 3000 });
    fireEvent.click(button('Undo'));
    expect(window.location.pathname).toBe('/editor');
  });

  it('stay the same when the user only looks at the draft', async () => {
    writeDraft({ ...saved, title: 'Draft title', updatedAt: '2025-01-01T10:00:00.000Z' });
    const page = render(<EditorClient figureId="fig_1" />);
    await findTitle('Draft title');
    page.unmount();
    expect(readDraft('fig_1')?.updatedAt).toBe('2025-01-01T10:00:00.000Z');
  });

  it('change when the user takes back a change of the draft', async () => {
    writeDraft({ ...saved, title: 'Draft title' });
    const page = render(<EditorClient figureId="fig_1" />);
    await findTitle('Draft title');
    rename('Newer title');
    await waitFor(() => expect(readDraft('fig_1')?.title).toBe('Newer title'), { timeout: 3000 });
    fireEvent.click(button('Undo'));
    page.unmount();
    expect(readDraft('fig_1')?.title).toBe('Draft title');
  });
});

it('signing out in the editor removes the last change too, after a question', async () => {
  storage.getFigureById.mockResolvedValue(saved);
  session.useSession.mockReturnValue({ data: { user: { id: 'ann', name: 'Ann' } } });
  session.signOut.mockResolvedValue({ url: '/login' });
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ user: { id: 'ann' } }))));
  login.openLoginPage.mockImplementation(() => {
    expect(asksBeforeClosing()).toBe(false);
    window.dispatchEvent(new Event('pagehide'));
  });
  render(<><UserMenu /><EditorClient figureId="fig_1" /></>);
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
