import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import EditorClient from '@/app/(app)/editor/EditorClient';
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
  fireEvent.click(screen.getAllByRole('button', { name: 'Remove panel' })[0]);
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
  expect(list()).toEqual(['aChart a', 'bChart b']);
  fireEvent.drop(screen.getByRole('button', { name: 'Edit panel a' }), { dataTransfer: { getData: () => '1' } });
  expect(list()).toEqual(['aChart b', 'bChart a']);
});

it('says so when a chart of the figure was deleted, or when there is no such paper', async () => {
  const { unmount } = await openPaper(twoCharts(), [charts[0]]);
  expect(screen.getByRole('button', { name: /Choose panel B.*cannot be found/ })).toBeTruthy();
  unmount();
  render(<PaperPage paperId="none" figureId="none" />);
  expect(await screen.findByText(/This paper could not be found/)).toBeTruthy();
});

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
  });

  it('changes the journal of the whole paper', async () => {
    await open();
    act(() => { fireEvent.change(screen.getByLabelText('Journal'), { target: { value: 'gim' } }); });
    await waitFor(() => expect(storedPapers()[0].journal).toBe('gim'));
  });
});
