import { render, waitFor } from '@testing-library/react';
import React from 'react';
import { expect, it } from 'vitest';
import { createPanelFromFigure } from '@/components/composer/composition';
import type { SavedFigure } from '@/lib/figures/types';
import { parseFile } from '@/lib/parser/csv-parser';
import { ChartRenderer } from '../ChartRenderer';

const NOTE = 'Only the first 3 rows of the file are used';
const TABLES: [string, object[]][] = [
  ['bar-chart', [{ x: 'a', y: 1 }, { x: 'b', y: 2 }, { x: 'c', y: 3 }]],
  ['radar', ['a', 'b', 'c'].map((metric) => ({ metric, method: 'A', score: 0.5 }))],
  ['forest-plot', [1, 2, 3].map((i) => ({ study: `S${i}`, effect: 1, ci_lower: 0.5, ci_upper: 2 }))],
  ['pedigree-tree', [1, 2, 3].map((i) => ({ individualId: `P${i}`, sex: 'male' }))],
];

it.each(TABLES)('says in the figure and in its description that the file was cut: %s', async (templateId, data) => {
  const draw = (isCut: boolean) => render(<ChartRenderer templateId={templateId} data={data} config={{ isCut }} width={600} height={400} />).container;
  const cut = draw(true);
  await waitFor(() => expect(cut.querySelector('[data-figure]')?.textContent).toContain(NOTE));
  expect(cut.querySelector('[data-figure]')!.getAttribute('aria-label')).toContain(NOTE);
  const whole = draw(false);
  await waitFor(() => expect(whole.querySelector('[data-figure]')?.getAttribute('aria-label')).toBeTruthy());
  expect(whole.textContent).not.toContain('Only the first');
});

it('is remembered from the upload to a composed figure', async () => {
  const file = new File(['a,b\n', '1,2\n'.repeat(10_050)], 'big.csv');
  expect((await parseFile(file)).isCut).toBeFalsy();
  Object.defineProperty(file, 'size', { value: 11 * 1024 * 1024 });
  expect((await parseFile(file)).isCut).toBe(true);

  const figure = { id: 'f', title: 'F', templateId: 'bar-chart', dataSnapshot: { headers: ['a'], rows: [[1]], isCut: true } } as unknown as SavedFigure;
  expect(createPanelFromFigure(figure, 0).isCut).toBe(true);
});
