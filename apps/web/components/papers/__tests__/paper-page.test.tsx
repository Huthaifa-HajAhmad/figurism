import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import EditorClient from '@/app/(app)/editor/EditorClient';
import { FORGET_WORK, KEEP_WORK_NOW } from '@/lib/figures/account-work';
import { createPanel, createPaperFigure } from '@/lib/papers/paper';
import { openPaper, paperWith, savedChart, storedPapers, storeInBrowser } from '@/test/papers';
import { PaperPage } from '../PaperPage';

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const outline = () => within(screen.getByRole('navigation', { name: 'This paper' }));
const twoCharts = () => paperWith({ panels: ['a', 'b'].map((chartId, slotIndex) => createPanel(slotIndex, { chartId })) });
const charts = [savedChart('a'), savedChart('b')];

describe('saving', () => {
  it('keeps the figure after the page was closed and opened again', async () => {
    const paper = paperWith();
    const { unmount } = await openPaper(paper);
    fireEvent.click(screen.getByText('Two stacked'));
    fireEvent.click(screen.getByText('Caption'));
    fireEvent.change(screen.getByLabelText('Note for panel A'), { target: { value: 'Genes that changed.' } });
    // The user leaves at once, before the pause of the automatic saving is over.
    unmount();
    render(<PaperPage paperId={paper.id} figureId={paper.figures[0].id} />);
    expect((await screen.findByTitle('Edit the caption')).textContent).toContain('Genes that changed.');
    expect(screen.getByRole('button', { name: 'Two stacked' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('happens by itself, and the page says where', async () => {
    await openPaper(paperWith());
    fireEvent.change(screen.getByLabelText('Title of the paper'), { target: { value: 'New title' } });
    expect(await screen.findByText('Saved in this browser')).toBeTruthy();
    expect(storedPapers()[0].title).toBe('New title');
  });

  it('does not write a paper that nobody changed', async () => {
    const { unmount } = await openPaper(paperWith());
    const before = localStorage.getItem('figurism_papers_v1');
    unmount();
    expect(localStorage.getItem('figurism_papers_v1')).toBe(before);
  });
});

it('undo takes back a change of the figure', async () => {
  await openPaper(paperWith());
  fireEvent.click(screen.getAllByRole('button', { name: /^Remove panel/ })[0]);
  expect(screen.getByText('Choose panel A')).toBeTruthy();
  fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true });
  expect(screen.queryByText('Choose panel A')).toBeNull();
});

it('a figure can be added, moved and removed, and its number follows its place', async () => {
  const paper = paperWith();
  await openPaper(paper);
  fireEvent.click(screen.getByRole('button', { name: 'Add a figure' }));
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Figure 2 of My paper');
  expect(window.location.pathname).toMatch(new RegExp(`^/papers/${paper.id}/`));
  fireEvent.click(screen.getByRole('button', { name: 'Earlier' }));
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Figure 1 of My paper');
  fireEvent.click(screen.getByRole('button', { name: 'Remove figure' }));
  expect(outline().getAllByRole('link', { name: /^Figure/ })).toHaveLength(1);
  // The last figure stays, because a paper needs one.
  expect(screen.queryByRole('button', { name: 'Remove figure' })).toBeNull();
  expect(screen.getAllByRole('button', { name: /your own chart for panel/ })).toHaveLength(2);
});

it('one choice gives every chart of the paper the same colors, and the charts keep their own', async () => {
  const bars = savedChart('a', { templateId: 'bar-chart', editorState: { columnMappings: { x: 'dose', y: 'effect' }, styles: { colors: ['#111111'] }, zoom: 100 } });
  const paper = paperWith({ panels: [createPanel(0, { chartId: 'a' })] });
  await openPaper({ ...paper, figures: [...paper.figures, createPaperFigure({ panels: [createPanel(0, { chartId: 'a' })] })] }, [bars]);
  const color = () => document.querySelector('.bar')?.getAttribute('fill');
  await waitFor(() => expect(color()).toBe('#111111'));
  fireEvent.click(within(screen.getByRole('group', { name: 'Colors of the whole paper' })).getByRole('button', { name: /Okabe/ }));
  await waitFor(() => expect(color()).toBe('#E69F00'));
  fireEvent.click(outline().getByRole('link', { name: 'Figure 2' }));
  await waitFor(() => expect(color()).toBe('#E69F00'));
  fireEvent.click(screen.getByRole('button', { name: 'Each chart keeps its own' }));
  await waitFor(() => expect(color()).toBe('#111111'));
});

it('panels that are dropped on each other change places', async () => {
  await openPaper(twoCharts(), charts);
  const list = () => outline().getAllByRole('link', { name: /Chart/ }).map((link) => link.textContent);
  expect(list()).toEqual(['a Chart a', 'b Chart b']);
  fireEvent.drop(screen.getByRole('button', { name: 'Edit panel a' }), { dataTransfer: { getData: () => '1' } });
  expect(list()).toEqual(['a Chart b', 'b Chart a']);
});

it('says so when a chart of the figure was deleted, or when there is no such paper', async () => {
  const { unmount } = await openPaper(twoCharts(), [charts[0]]);
  expect(screen.getByRole('button', { name: /Choose panel B.*could not be loaded/ })).toBeTruthy();
  unmount();
  render(<PaperPage paperId="none" figureId="none" />);
  expect(await screen.findByText(/This paper could not be found/)).toBeTruthy();
});

/** The size of one unit of the drawing in print, in points. A pixel has 0.75 pt. */
const unitsInPrint = () => {
  const svg = document.querySelector('svg[data-figure]')!;
  return (0.75 * Number(svg.getAttribute('width'))) / Number(svg.getAttribute('viewBox')!.split(' ')[2]);
};

describe('a chart of a paper in the editor', () => {
  const open = async () => {
    const paper = { ...twoCharts(), paletteId: 'okabe_ito' };
    storeInBrowser([paper], [savedChart('a', { templateId: 'bar-chart' }), charts[1]]);
    render(<EditorClient figureId="a" />);
    await screen.findByRole('navigation', { name: 'This paper' });
    return paper;
  };

  it('leads back to its figure, and shows the other panels', async () => {
    const paper = await open();
    const way = within(screen.getByRole('navigation', { name: 'Where you are' }));
    expect(way.getByRole('link', { name: 'Figure 1' })).toHaveProperty('pathname', `/papers/${paper.id}/${paper.figures[0].id}`);
    expect(outline().getByRole('link', { current: 'page' }).textContent).toContain('Chart a');
    expect(outline().getByRole('link', { name: /Chart b/ })).toHaveProperty('pathname', '/editor/b');
  });

  it('has the colors of the paper and the size of its panel', async () => {
    await open();
    await waitFor(() => expect(document.querySelector('.bar')?.getAttribute('fill')).toBe('#E69F00'));
    // Two panels stand side by side on 183 mm.
    expect(screen.getByText(/^89 mm wide/)).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Marks' }));
    expect(screen.getByText(/All charts of this paper have the same colors/)).toBeTruthy();
    expect((screen.getByLabelText('Color of 1') as HTMLInputElement).value.toUpperCase()).toBe('#E69F00');
  });

  it('has the text size of the journal of the paper, not of its own journal', async () => {
    await open();
    await waitFor(() => expect(document.querySelector('.bar')).toBeTruthy());
    const journalOf = (unit: number) => expect(unitsInPrint()).toBeCloseTo(unit, 2);
    journalOf(0.583);
    act(() => { fireEvent.change(screen.getByLabelText('Journal'), { target: { value: 'gim' } }); });
    await waitFor(() => journalOf(0.7));
  });

  it('changes the journal of the whole paper', async () => {
    await open();
    act(() => { fireEvent.change(screen.getByLabelText('Journal'), { target: { value: 'gim' } }); });
    await waitFor(() => expect(storedPapers()[0].journal).toBe('gim'));
  });
});

describe('work in more than one place', () => {
  const titleField = () => screen.getByLabelText('Title of the paper') as HTMLTextAreaElement;
  /** Another tab wrote this into the storage that all tabs of the browser share. */
  const writeInOtherTab = (changes: object) => {
    localStorage.setItem('figurism_papers_v1', JSON.stringify([{ ...storedPapers()[0], updatedAt: '2098-01-01T00:00:00.000Z', ...changes }]));
    act(() => { window.dispatchEvent(new StorageEvent('storage', { key: 'figurism_papers_v1' })); });
  };

  it('shows a change from another tab, so that the next change here does not remove it', async () => {
    const paper = paperWith();
    await openPaper(paper);
    writeInOtherTab({ title: 'Changed in the other tab', journal: 'gim' });
    expect(titleField().value).toBe('Changed in the other tab');
    fireEvent.change(titleField(), { target: { value: 'Then here' } });
    await waitFor(() => expect(storedPapers()[0]).toMatchObject({ title: 'Then here', journal: 'gim' }));
  });

  it('keeps a change that is not saved yet', async () => {
    await openPaper(paperWith());
    fireEvent.change(titleField(), { target: { value: 'Typing here' } });
    writeInOtherTab({ title: 'Other tab' });
    expect(titleField().value).toBe('Typing here');
  });

  it('keeps the undo steps when the only new version is its own', async () => {
    await openPaper(paperWith());
    fireEvent.change(titleField(), { target: { value: 'New title' } });
    await screen.findByText('Saved in this browser');
    act(() => { window.dispatchEvent(new StorageEvent('storage', { key: 'figurism_papers_v1' })); });
    fireEvent.click(screen.getByRole('button', { name: /^Undo/ }));
    expect(titleField().value).toBe('My paper');
  });

  it('looks for a change from another computer when the user comes back to the tab', async () => {
    const paper = paperWith();
    await openPaper(paper);
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ paper: { ...paper, title: 'From the laptop', updatedAt: '2098-01-01T00:00:00.000Z' } }))));
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await waitFor(() => expect(titleField().value).toBe('From the laptop'));
  });

  it('does not save the copy of another tab again, also when the server never got it', async () => {
    await openPaper(paperWith());
    writeInOtherTab({ title: 'Other tab', owner: 'ann', isUploaded: false });
    expect(titleField().value).toBe('Other tab');
    // Longer than the pause before the page saves by itself.
    await act(() => new Promise((resolve) => { setTimeout(resolve, 700); }));
    expect(storedPapers()[0].updatedAt).toBe('2098-01-01T00:00:00.000Z');
  });

  it('sends a paper that the server never got, as soon as it is opened', async () => {
    const paper = paperWith();
    const sent: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (address: string, options: RequestInit = {}) => {
      if (address === '/api/auth/session') return new Response(JSON.stringify({ user: { id: 'ann' } }));
      if (options.method !== 'POST') return new Response('{}', { status: 404 });
      sent.push(address);
      return new Response(JSON.stringify({ paper, persisted: true }));
    }));
    await openPaper({ ...paper, owner: 'ann', isUploaded: false } as never);
    expect(await screen.findByText('Saved to your account')).toBeTruthy();
    expect(sent).toEqual(['/api/papers']);
  });

  it('tries a failed save again when the user leaves', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { unmount } = await openPaper(paperWith());
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
    fireEvent.change(titleField(), { target: { value: 'Must not get lost' } });
    expect(await screen.findByText(/Not saved/)).toBeTruthy();
    full.mockRestore();
    unmount();
    expect(storedPapers()[0].title).toBe('Must not get lost');
  });
});

describe('undo with more than one figure', () => {
  const heading = () => screen.getByRole('heading', { level: 1 }).textContent;
  const undo = () => fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true });

  it('goes to the figure that it changes', async () => {
    const paper = paperWith();
    await openPaper({ ...paper, figures: [...paper.figures, createPaperFigure()] });
    fireEvent.click(screen.getByText('Two stacked'));
    fireEvent.click(outline().getByRole('link', { name: 'Figure 2' }));
    undo();
    expect(heading()).toBe('Figure 1 of My paper');
    expect(window.location.pathname).toContain(paper.figures[0].id);
  });

  it('goes back to an existing address after it removed the open figure', async () => {
    const paper = paperWith();
    await openPaper(paper);
    fireEvent.click(screen.getByRole('button', { name: 'Add a figure' }));
    undo();
    expect(heading()).toBe('Figure 1 of My paper');
    expect(window.location.pathname).toContain(paper.figures[0].id);
  });
});

describe('signing out with a change that waits', () => {
  const removePanel = async () => {
    await openPaper(paperWith());
    fireEvent.click(screen.getAllByRole('button', { name: /^Remove/ })[0]);
  };

  it('stores the change first, so that the question before signing out can name the paper', async () => {
    await removePanel();
    window.dispatchEvent(new Event(KEEP_WORK_NOW));
    expect(storedPapers()[0].figures[0].panels).toHaveLength(1);
  });

  it('does not bring the paper back after the browser forgot it', async () => {
    await removePanel();
    window.dispatchEvent(new Event(FORGET_WORK));
    localStorage.clear();
    window.dispatchEvent(new Event('pagehide'));
    cleanup();
    expect(localStorage.getItem('figurism_papers_v1')).toBeNull();
  });
});

it('ignores something that is not a panel when it is dropped on a panel', async () => {
  await openPaper(twoCharts(), charts);
  fireEvent.drop(screen.getByRole('button', { name: 'Edit panel b' }), { dataTransfer: { getData: () => '' } });
  expect(outline().getAllByRole('link', { name: /Chart/ }).map((link) => link.textContent)).toEqual(['a Chart a', 'b Chart b']);
});

it('Escape closes the caption also from a text field, and the keyboard goes back', async () => {
  await openPaper(paperWith());
  const button = screen.getByRole('button', { name: /^Caption/ });
  button.focus();
  fireEvent.click(button);
  const drawer = screen.getByRole('region', { name: 'Caption of Figure 1' });
  expect(drawer.contains(document.activeElement)).toBe(true);
  fireEvent.keyDown(screen.getByLabelText('Note for panel A'), { key: 'Escape' });
  expect(screen.queryByRole('region', { name: 'Caption of Figure 1' })).toBeNull();
  expect(document.activeElement).toBe(button);
});

it('does not add a figure to the paper when the user decides to stay in the editor', async () => {
  storeInBrowser([twoCharts()], charts);
  render(<EditorClient figureId="a" />);
  await screen.findByRole('navigation', { name: 'This paper' });
  fireEvent.click(screen.getByTitle('Click to rename figure'));
  fireEvent.change(screen.getByPlaceholderText('Figure Title...'), { target: { value: 'Changed' } });
  fireEvent.keyDown(screen.getByPlaceholderText('Figure Title...'), { key: 'Enter' });
  fireEvent.click(outline().getByRole('button', { name: 'Add a figure' }));
  fireEvent.click(screen.getByRole('button', { name: 'Stay here' }));
  expect(outline().getAllByRole('link', { name: /^Figure/ })).toHaveLength(1);
  fireEvent.click(outline().getByRole('button', { name: 'Add a figure' }));
  fireEvent.click(screen.getByRole('button', { name: 'Leave without saving' }));
  expect(outline().getAllByRole('link', { name: /^Figure/ })).toHaveLength(2);
});
