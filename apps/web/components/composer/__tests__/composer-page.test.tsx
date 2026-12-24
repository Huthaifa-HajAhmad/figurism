import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ComposerPage from '@/app/(app)/composer/page';
import { useCompositionStore } from '@/stores/composition-store';
import { createInitialComposition } from '../composition';

const respondWith = (status: number, body: unknown = {}) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));

const stubClipboard = (writeText: () => Promise<void>) =>
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { clipboard: { writeText } }));

beforeEach(() => {
  localStorage.clear();
  useCompositionStore.setState({ composition: createInitialComposition() });
  respondWith(401);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('panels that a smaller layout hides', () => {
  it('are not counted and not offered for caption notes, but the page says that they exist', async () => {
    render(<ComposerPage />);
    fireEvent.click(screen.getByText('Caption'));
    expect(screen.getAllByPlaceholderText(/Describe Panel/)).toHaveLength(2);

    // Moves the panel of slot B to slot C. The layout 1 × 2 has no slot C.
    fireEvent.click(screen.getAllByTitle('Cycle slot position')[1]!);
    fireEvent.click(screen.getByText('1 × 2 Row'));

    expect(screen.getByText('1 Assigned')).toBeTruthy();
    expect(screen.getAllByPlaceholderText(/Describe Panel/)).toHaveLength(1);
    expect(screen.getByText(/1 more panel is hidden/i)).toBeTruthy();
  });
});

describe('the dialog that assigns a panel', () => {
  const openDialog = () => fireEvent.click(screen.getByText('Assign Panel C'));

  it('says so when the figures on the server could not be loaded', async () => {
    respondWith(500);
    render(<ComposerPage />);
    openDialog();
    expect(await screen.findByText(/could not be loaded/i)).toBeTruthy();
    expect(screen.queryByText(/No saved figures found/i)).toBeNull();
  });

  it('says that there are no figures only when that is known', async () => {
    render(<ComposerPage />);
    openDialog();
    expect(await screen.findByText(/No saved figures found/i)).toBeTruthy();
    expect(screen.queryByText(/could not be loaded/i)).toBeNull();
  });
});

describe('copying the caption', () => {
  const copyButton = () => screen.getByTitle('Copy formatted markdown caption');
  const isMarked = () => within(copyButton()).queryByText('Copied') !== null;
  const copy = async () => {
    await act(async () => { fireEvent.click(copyButton()); });
  };

  it('shows an error and no "copied" mark when the browser refuses', async () => {
    stubClipboard(async () => { throw new Error('NotAllowedError'); });
    render(<ComposerPage />);
    fireEvent.click(screen.getByText('Caption'));
    await copy();
    expect(await screen.findByText(/could not be copied/i)).toBeTruthy();
    expect(isMarked()).toBe(false);
  });

  it('keeps the mark for its full time after a second copy', async () => {
    stubClipboard(async () => {});
    render(<ComposerPage />);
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
