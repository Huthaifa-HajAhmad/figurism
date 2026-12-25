import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import DashboardPage from '@/app/(app)/(pages)/dashboard/page';
import { createPanel } from '@/lib/papers/paper';
import { paperWith, savedChart, storedPapers, storeInBrowser } from '@/test/papers';

const respondWith = (status: number) => vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status })));

beforeEach(() => {
  localStorage.clear();
  respondWith(401);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const row = async (name: string) => within(await screen.findByRole('region', { name }));

it('shows a chart of a paper in the paper, and every other chart in "Unsorted"', async () => {
  storeInBrowser([paperWith({ panels: [createPanel(0, { chartId: 'a' })] })], [savedChart('a'), savedChart('b')]);
  render(<DashboardPage />);
  expect((await row('My paper')).getByRole('link', { name: 'Open figure 1 of My paper' })).toBeTruthy();
  const unsorted = await row('Unsorted');
  expect(unsorted.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual(['Chart b']);
});

it('counts what is to fix in all figures of a paper', async () => {
  storeInBrowser([paperWith()]);
  render(<DashboardPage />);
  // Both panels are examples.
  expect(await (await row('My paper')).findByText('2 things to fix')).toBeTruthy();
});

it('puts a chart into a paper as its own figure', async () => {
  storeInBrowser([paperWith()], [savedChart('a')]);
  render(<DashboardPage />);
  fireEvent.change((await row('Unsorted')).getByLabelText('Put Chart a into a paper'), { target: { value: storedPapers()[0].id } });
  expect(await (await row('My paper')).findByRole('link', { name: 'Open figure 2 of My paper' })).toBeTruthy();
  expect(storedPapers()[0].figures[1]).toMatchObject({ layoutGrid: '1x1', columns: 'one', panels: [{ chartId: 'a' }] });
  expect(screen.queryByRole('region', { name: 'Unsorted' })).toBeNull();
});

it('makes a new paper that starts with the chart', async () => {
  storeInBrowser([], [savedChart('a')]);
  render(<DashboardPage />);
  fireEvent.change((await row('Unsorted')).getByLabelText('Put Chart a into a paper'), { target: { value: 'new' } });
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: ' Growth ' } });
  fireEvent.change(screen.getByLabelText('Journal'), { target: { value: 'ajhg' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create the paper' }));
  await waitFor(() => expect(storedPapers()).toMatchObject([{ title: 'Growth', journal: 'ajhg', figures: [{ panels: [{ chartId: 'a' }] }] }]));
});

it('gives a paper without a title a name, so that its links can be read', async () => {
  storeInBrowser([{ ...paperWith(), title: '' }]);
  render(<DashboardPage />);
  expect((await row('Untitled paper')).getByRole('link', { name: 'Untitled paper' })).toBeTruthy();
});

it('keeps the charts of a deleted paper', async () => {
  storeInBrowser([paperWith({ panels: [createPanel(0, { chartId: 'a' })] })], [savedChart('a')]);
  vi.stubGlobal('confirm', () => true);
  render(<DashboardPage />);
  fireEvent.click((await row('My paper')).getByRole('button', { name: 'Delete the paper My paper' }));
  expect((await row('Unsorted')).getByRole('heading', { name: 'Chart a' })).toBeTruthy();
});

it('says that there is nothing only when that is known', async () => {
  respondWith(500);
  const { unmount } = render(<DashboardPage />);
  expect(await screen.findByText(/on the server could not be loaded/)).toBeTruthy();
  expect(screen.queryByText('Nothing here yet')).toBeNull();
  unmount();
  respondWith(401);
  render(<DashboardPage />);
  expect(await screen.findByText('Nothing here yet')).toBeTruthy();
});

it('puts two charts into the same paper when the user is faster than the server', async () => {
  storeInBrowser([paperWith()], [savedChart('a'), savedChart('b')]);
  render(<DashboardPage />);
  const unsorted = await row('Unsorted');
  const { id } = storedPapers()[0];
  for (const name of ['Chart a', 'Chart b']) fireEvent.change(unsorted.getByLabelText(`Put ${name} into a paper`), { target: { value: id } });
  await waitFor(() => expect(storedPapers()[0].figures.slice(1).map(({ panels }) => panels[0].chartId)).toEqual(['a', 'b']));
});

it('makes only one paper when the button is pressed twice', async () => {
  render(<DashboardPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'New paper' }));
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Growth' } });
  const create = screen.getByRole('button', { name: 'Create the paper' });
  fireEvent.click(create);
  fireEvent.click(create);
  await waitFor(() => expect(storedPapers()).toHaveLength(1));
});

it('counts also the figures that are outside of the visible part of the row', async () => {
  /** Reports only what the test calls visible, like the browser does for a row that can be scrolled. */
  vi.stubGlobal('IntersectionObserver', class {
    constructor(private report: (entries: object[]) => void) {}
    observe(element: Element) { this.report([{ isIntersecting: element.tagName === 'OL' }]); }
    disconnect() {}
  });
  storeInBrowser([paperWith()]);
  render(<DashboardPage />);
  expect(await (await row('My paper')).findByText('2 things to fix')).toBeTruthy();
});
