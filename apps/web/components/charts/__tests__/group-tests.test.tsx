import React from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { EditorStyles, FigureAnnotation } from '@/lib/figures/types';
import { ChartRenderer } from '../ChartRenderer';

afterEach(cleanup);

const DATA = Object.entries({ A: [5.1, 4.9, 6.2, 5.8, 6.0], B: [7.1, 6.8, 7.9, 8.4, 6.5, 7.7] })
  .flatMap(([g, values]) => values.map((v) => ({ g, v, sd: 1 })));
const BRACKET: FigureAnnotation = { id: 'b', type: 'bracket', group1: 'A', group2: 'B', yElevation: 30, label: '', isCalculated: true };

async function draw(templateId: string, mappings: Record<string, string>, styles: EditorStyles = { groupTest: 'welch' }, data: object[] = DATA) {
  cleanup();
  const { container } = render(<ChartRenderer templateId={templateId} data={data} config={{ mappings }} styles={styles} annotations={[BRACKET]} width={600} height={400} />);
  await waitFor(() => expect(container.querySelector('.annotation-bracket')).toBeTruthy(), { timeout: 10000 });
  return {
    label: container.querySelector('.annotation-bracket text')!.textContent,
    notes: [...container.querySelectorAll<SVGElement>('.note')].map((note) => note.dataset.text),
    description: screen.getByRole('img').getAttribute('aria-label'),
  };
}

describe.each([['bar-chart', { x: 'g', y: 'v' }], ['box-plot', { x: 'g', y: 'v' }], ['violin-plot', { group: 'g', value: 'v' }]])('%s', (id, mappings) => {
  it('writes the p-value above the bracket, and the test and the number of values into the figure', async () => {
    const { label, notes, description } = await draw(id, mappings);
    expect(label).toBe('p = 0.00125');
    expect(notes).toEqual(["Welch's t-test, two-sided", 'n = 5 (A), 6 (B)']);
    expect(description).toContain('A – B: p = 0.00125.');
  });

  it('calculates again when the table changes', async () => {
    expect((await draw(id, mappings, undefined, DATA.filter(({ v }) => v !== 4.9))).notes).toContain('n = 4 (A), 6 (B)');
  });

  it('still tests the values that an axis limit hides', async () => {
    expect((await draw(id, mappings, { groupTest: 'welch', yMax: 7 })).label).toBe('p = 0.00125');
  });
});

it('tests no means as if they were single values', async () => {
  const { label, notes } = await draw('bar-chart', { x: 'g', y: 'v', yError: 'sd' });
  expect(label).toBe('n/a');
  expect(notes).toContain("No Welch's t-test: the table holds means, not single values");
});

it('says nothing about a log axis in a bar chart, which never has one', async () => {
  const note = 'The test uses the values themselves, not their logarithms';
  const styles: EditorStyles = { groupTest: 'welch', yScale: 'log' };
  expect((await draw('bar-chart', { x: 'g', y: 'v' }, styles)).notes).not.toContain(note);
  expect((await draw('box-plot', { x: 'g', y: 'v' }, styles)).notes).toContain(note);
});

describe.each([['bar-chart', { x: 'g', y: 'v' }], ['box-plot', { x: 'g', y: 'v' }], ['violin-plot', { group: 'g', value: 'v' }]])('a paired test in a %s', (id, mappings) => {
  it('connects the values of the same patient, in any order of the rows', async () => {
    // R: t.test(c(5.1, 4.9, 6.2, 5.8, 6.0), c(7.1, 6.8, 7.9, 8.4, 6.5), paired = TRUE)
    const values = { A: [5.1, 4.9, 6.2, 5.8, 6.0], B: [7.1, 6.8, 7.9, 8.4, 6.5] };
    const rows = Object.entries(values).flatMap(([g, list]) => list.map((v, i) => ({ g, v, patient: `P${i}` })));
    const { label, notes } = await draw(id, mappings, { groupTest: 'paired-t', testSubject: 'patient' }, [...rows.slice(3), ...rows.slice(0, 3)]);
    expect(label).toBe('p = 0.00722');
    expect(notes).toContain('n = 5 pairs, matched by "patient"');
  });
});
