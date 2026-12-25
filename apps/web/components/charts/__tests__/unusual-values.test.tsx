import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { EditorStyles } from '@/lib/figures/types';
import type { ChartProps } from '../renderers/BarChart';
import { ForestPlot } from '../renderers/ForestPlot';
import { LineChart } from '../renderers/LineChart';
import { ManhattanPlot } from '../renderers/ManhattanPlot';
import { MutationLollipop } from '../renderers/MutationLollipop';
import { VolcanoPlot } from '../renderers/VolcanoPlot';

afterEach(cleanup);

function draw(Chart: React.ComponentType<ChartProps>, data: object[], mappings: Record<string, string>, styles?: EditorStyles) {
  const { container } = render(<Chart data={data} config={{ mappings }} styles={styles} width={600} height={400} />);
  return {
    container,
    notes: [...container.querySelectorAll<SVGElement>('.note')].map((note) => note.dataset.text),
    texts: [...container.querySelectorAll('text')].map((node) => node.textContent),
  };
}

describe('line chart', () => {
  const columns = { x: 'x', y: 'y', color: 'group' };

  it('leaves out values without a group name and says so', () => {
    const data = [{ x: 1, y: 2, group: 'Drug' }, { x: 2, y: 3, group: 'Drug' }, { x: 1, y: 8, group: '' }];
    const { container, notes } = draw(LineChart, data, columns);
    expect(container.querySelectorAll('.line')).toHaveLength(1);
    expect(notes).toEqual(['1 value without a group name is left out']);
  });

  it('draws one line when the group column is empty', () => {
    const { container, notes } = draw(LineChart, [{ x: 1, y: 2, group: '' }, { x: 2, y: 3, group: null }], columns);
    expect(container.querySelectorAll('.line')).toHaveLength(1);
    expect(notes).toEqual([]);
  });
});

describe('Manhattan plot', () => {
  const columns = { chromosome: 'chr', position: 'pos', pvalue: 'p', rsid: 'rsid' };

  it('leaves out a negative position, which would lie in another chromosome', () => {
    const { container, notes } = draw(ManhattanPlot, [{ chr: 1, pos: 100, p: 0.1 }, { chr: 2, pos: -50, p: 0.1 }], columns);
    expect(container.querySelectorAll('circle')).toHaveLength(1);
    expect(notes).toEqual(['1 row without a usable value in "chr", "pos" or "p" is left out']);
  });

  it('draws the limit of the user at 0', () => {
    const { container } = draw(ManhattanPlot, [{ chr: 1, pos: 100, p: 0.1 }], columns, { thresholdY: 0, thresholdColor: '#123456' });
    expect(container.querySelectorAll('line[stroke="#123456"]')).toHaveLength(1);
  });
});

it.each([
  ['Manhattan', ManhattanPlot, { chromosome: 'chr', position: 'pos', pvalue: 'p' }],
  ['volcano', VolcanoPlot, { x: 'log2fc', y: 'p' }],
])('says where a p-value of 0 is drawn: %s', (_name, Chart, mappings) => {
  const rows = [{ chr: 1, pos: 100, log2fc: 2, p: 0 }, { chr: 1, pos: 200, log2fc: 1, p: 0.1 }];
  expect(draw(Chart, rows, mappings).notes).toEqual(['1 value of 0 in "p" is drawn at 5e-324, the smallest number of a computer']);
  expect(draw(Chart, rows, mappings, { yMax: 50 }).notes).toEqual(['1 value lies outside the y axis']);
});

describe('lollipop plot', () => {
  const columns = { pos: 'pos', count: 'count' };

  it('leaves out a negative count and says so', () => {
    const { container, notes } = draw(MutationLollipop, [{ pos: 10, count: 4, protein_length: 50 }, { pos: 20, count: -3, protein_length: 50 }], columns);
    expect(container.querySelectorAll('.lollipop-head')).toHaveLength(1);
    expect(notes).toEqual(['1 row without a usable value in "pos" or "count" is left out']);
  });

  it('leaves out a position before the protein', () => {
    const { container, notes } = draw(MutationLollipop, [{ pos: 10, count: 4, protein_length: 50 }, { pos: -5, count: 3, protein_length: 50 }], columns);
    expect(container.querySelectorAll('.lollipop-head')).toHaveLength(1);
    expect(notes).toEqual(['1 row without a usable value in "pos" or "count" is left out']);
  });

  it('puts counts of 0 on the protein', () => {
    const { container } = draw(MutationLollipop, [{ pos: 10, count: 0, protein_length: 50 }], columns);
    const head = container.querySelector('.lollipop-head')!;
    expect(Number(head.getAttribute('r'))).toBeLessThan(4);
    expect(Number(head.getAttribute('cy'))).toBeGreaterThan(200);
  });
});

describe('forest plot', () => {
  const resultOf = (effect: number, lo: number, hi: number) =>
    draw(ForestPlot, [{ study: 'A', effect, lo, hi }], { study: 'study', effect: 'effect', ci_lower: 'lo', ci_upper: 'hi' }).texts.find((text) => /^[-\d.e]+ \(/.test(text ?? ''));

  it.each([
    [1.5, 1.1, 2, '1.50 (1.10–2.00)'],
    [0, -0.5, 0.5, '0.00 (-0.50–0.50)'],
    // Two decimals would turn these into 0, or into an interval without a width.
    [0.004, 0.001, 0.007, '0.004 (0.001–0.007)'],
    [0.012, 0.01, 0.014, '0.012 (0.010–0.014)'],
    [2e-9, 1e-9, 3e-9, '2e-9 (1e-9–3e-9)'],
  ])('writes %d (%d to %d) with enough decimals', (effect, lo, hi, expected) => {
    expect(resultOf(effect, lo, hi)).toBe(expected);
  });
});
