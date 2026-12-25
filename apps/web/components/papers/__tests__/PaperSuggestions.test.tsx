import * as navigation from 'next/navigation';
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createPanel, createPaperFigure } from '@/lib/papers/paper';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import { openPaper, paperWith, savedChart, storedPapers } from '@/test/papers';

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const genes = { headers: ['gene', 'log2fc', 'padj'], rows: Array.from({ length: 20 }, (_, i) => [`G${i}`, (i - 10) / 3, (i + 1) / 40]), isPersonalDataReviewed: true };
const chart = savedChart('a', { dataSnapshot: genes, editorState: { columnMappings: { x: 'log2fc', y: 'padj' }, styles: {}, annotations: [], zoom: 100 } });
const withChart = () => paperWith({ panels: [createPanel(0, { chartId: 'a' })] });
const ask = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'What could be missing?' }));
  return within(await screen.findByRole('dialog', { name: 'What could be missing' }));
};

it('appears only when the user asks', async () => {
  await openPaper(withChart(), [chart]);
  expect(screen.queryByText(/Add a second figure/)).toBeNull();
  expect(await (await ask()).findByText('Add a second figure: Volcano Plot')).toBeTruthy();
});

it('opens the table of the chart with the suggested columns, and leaves the paper as it was', async () => {
  const push = vi.fn();
  vi.spyOn(navigation, 'useRouter').mockReturnValue({ push } as never);
  const paper = withChart();
  await openPaper(paper, [chart]);
  fireEvent.click(await (await ask()).findByRole('button', { name: 'Create this chart: Volcano Plot, from the table of Figure 1, panel A' }));
  expect(push).toHaveBeenCalledWith('/editor');
  expect(useDataStore.getState().parsedData?.headers).toEqual(genes.headers);
  expect(useTemplateStore.getState()).toMatchObject({ selectedTemplateId: 'volcano-plot', columnMappings: { x: 'log2fc', y: 'padj', label: 'gene' } });
  expect(storedPapers()[0].figures).toEqual(paper.figures);
});

it('leads to the figure with a repeated panel', async () => {
  const paper = withChart();
  await openPaper({ ...paper, figures: [...paper.figures, createPaperFigure({ panels: [createPanel(0, { chartId: 'a' })] })] }, [chart]);
  fireEvent.click(await (await ask()).findByRole('button', { name: 'Open Figure 2, panel A: Check if both panels are needed' }));
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Figure 2 of My paper');
  expect(screen.queryByRole('dialog', { name: 'What could be missing' })).toBeNull();
});

it('says to a screen reader when it is ready', async () => {
  await openPaper(withChart(), [chart]);
  const dialog = await ask();
  const status = dialog.getByRole('status');
  expect(status.textContent).toBe('Reading the tables…');
  await dialog.findByText('Add a second figure: Volcano Plot');
  // The same element changes its text, because a new one is often not read.
  expect(dialog.getByRole('status')).toBe(status);
  expect(status.textContent).toBe('1 suggestion');
});

it('says when it finds nothing', async () => {
  await openPaper(paperWith());
  expect(await (await ask()).findByText(/^Nothing found/)).toBeTruthy();
});
