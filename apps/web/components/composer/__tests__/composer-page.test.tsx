import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPanel } from '@/lib/papers/paper';
import { openPaper, paperWith } from '@/test/papers';

const respondWith = (status: number, body: unknown = {}) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));

const stubClipboard = (writeText: () => Promise<void>) =>
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { clipboard: { writeText } }));

beforeEach(() => {
  localStorage.clear();
  respondWith(401);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('panels that a smaller layout hides', () => {
  it('are not offered for caption notes, but the page says that they exist', async () => {
    const panels = [0, 2].map((slotIndex) => createPanel(slotIndex, { exampleId: 'box-plot' }));
    await openPaper(paperWith({ layoutGrid: '2x2', panels }));
    fireEvent.click(screen.getByText('Caption'));
    expect(screen.getAllByLabelText(/Note for panel/)).toHaveLength(2);

    fireEvent.click(screen.getByText('Side by side'));
    expect(screen.getAllByLabelText(/Note for panel/)).toHaveLength(1);
    expect(screen.getByText(/1 more panel is hidden/i)).toBeTruthy();
  });
});

describe('the window that chooses a panel', () => {
  const open = async () => {
    await openPaper(paperWith({ panels: [] }));
    fireEvent.click(screen.getByText('Choose panel B'));
  };

  it('says so when the charts on the server could not be loaded', async () => {
    respondWith(500);
    await open();
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByText(/could not be loaded/i)).toBeTruthy();
    expect(dialog.queryByText(/no saved charts/i)).toBeNull();
  });

  it('says that there are no charts only when that is known', async () => {
    await open();
    expect(screen.getByText(/no saved charts/i)).toBeTruthy();
    expect(screen.queryByText(/could not be loaded/i)).toBeNull();
  });
});

describe('copying the caption', () => {
  const copyButton = () => screen.getByTitle('Copy the caption as Markdown');
  const isMarked = () => within(copyButton()).queryByText('Copied') !== null;
  const copy = async () => {
    await act(async () => { fireEvent.click(copyButton()); });
  };

  it('shows an error and no "copied" mark when the browser refuses', async () => {
    stubClipboard(async () => { throw new Error('NotAllowedError'); });
    await openPaper(paperWith());
    fireEvent.click(screen.getByText('Caption'));
    await copy();
    expect(await screen.findByText(/could not be copied/i)).toBeTruthy();
    expect(isMarked()).toBe(false);
  });

  it('keeps the mark for its full time after a second copy', async () => {
    stubClipboard(async () => {});
    await openPaper(paperWith());
    fireEvent.click(screen.getByText('Caption'));
    vi.useFakeTimers();
    await copy();
    act(() => { vi.advanceTimersByTime(1500); });
    await copy();
    act(() => { vi.advanceTimersByTime(1500); });
    expect(isMarked()).toBe(true);
    act(() => { vi.advanceTimersByTime(600); });
    expect(isMarked()).toBe(false);
  });
});
