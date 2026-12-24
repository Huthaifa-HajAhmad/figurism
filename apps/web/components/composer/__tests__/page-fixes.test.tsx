import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createPanel } from '@/lib/papers/paper';
import { openPaper, paperWith, savedChart } from '@/test/papers';

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const boxes = savedChart('boxes', {
  title: 'Biomarker by group', templateId: 'box-plot',
  dataSnapshot: { headers: ['group', 'level'], rows: [1, 2, 3, 4, 40].map((value) => ['A', value]), isPersonalDataReviewed: true },
  editorState: { columnMappings: { x: 'group', y: 'level' }, styles: {}, zoom: 100 },
});
const paper = paperWith({ panels: [createPanel(0, { chartId: 'boxes' })] });
const panel = () => within(screen.getByRole('complementary', { name: 'Fixes and settings' }));
/** The first chart has to load its code. Looking for a role is slow in a drawing with many marks, so this looks for the text. */
const heading = (name: string) => screen.findByText(name, { selector: 'h2' }, { timeout: 10000 });

async function openFixes(...given: Parameters<typeof openPaper>) {
  await openPaper(...given);
  fireEvent.keyDown(document.body, { key: 'x' });
}

it('finds the marks that the caption does not explain, and can add the explanation', async () => {
  await openFixes(paper, [boxes]);
  await heading('2 things to fix');
  expect(panel().getByText(/does not explain the boxes and the circles/)).toBeTruthy();
  fireEvent.click(panel().getByRole('button', { name: 'Add this to the caption' }));
  expect(screen.getByTitle('Edit the caption').textContent).toMatch(/Biomarker by group\. Boxes show the median.*Circles are values beyond the whiskers\./);
  // Only the empty place is left.
  await heading('1 thing to fix');
  expect(panel().getByText('The caption explains every kind of mark.')).toBeTruthy();
});

it('accepts an explanation in the own words of the user', async () => {
  const introduction = 'Median and quartiles; circles are outliers.';
  await openFixes({ ...paper, figures: [{ ...paper.figures[0], layoutGrid: '1x1', captionIntroduction: introduction }] }, [boxes]);
  await heading('Nothing to fix');
});

it('does not call a figure finished when a chart has no rows', async () => {
  const empty = savedChart('empty', { dataSnapshot: { headers: ['dose', 'effect'], rows: [], isPersonalDataReviewed: true } });
  await openFixes(paperWith({ layoutGrid: '1x1', panels: [createPanel(0, { chartId: 'empty' })] }), [empty]);
  await heading('1 thing to fix');
  expect(panel().getByRole('button', { name: 'Open panel A' })).toBeTruthy();
});

it('leads to an empty place and to an example, and the numbers stand on the page', async () => {
  await openFixes(paperWith({ layoutGrid: '1x3' }));
  await heading('3 things to fix');
  expect(screen.getAllByRole('button', { name: /^\d to fix/ })[0].getAttribute('aria-label')).toBe('1 to fix: Panel C: choose a chart');
  fireEvent.click(panel().getAllByRole('button', { name: 'Choose your own chart' })[1]);
  expect(screen.getByRole('dialog', { name: 'Choose panel B' })).toBeTruthy();
});

it('checks the figure again when a panel changes, and says so in the list of figures', async () => {
  await openFixes({ ...paper, figures: [{ ...paper.figures[0], layoutGrid: '1x1' }] }, [boxes]);
  await heading('1 thing to fix');
  const outline = within(screen.getByRole('navigation', { name: 'This paper' }));
  expect(outline.getByRole('link', { name: 'Figure 1 1 to fix' })).toBeTruthy();
  fireEvent.click(panel().getByRole('button', { name: 'Add this to the caption' }));
  await waitFor(() => expect(outline.getByRole('img', { name: 'Nothing to fix' })).toBeTruthy());
});
