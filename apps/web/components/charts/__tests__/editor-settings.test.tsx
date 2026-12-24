import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { EditorStyles } from '@/lib/figures/types';
import type { ChartProps } from '../renderers/BarChart';
import { Heatmap } from '../renderers/Heatmap';
import { MutationLollipop } from '../renderers/MutationLollipop';
import { PedigreeTree } from '../renderers/PedigreeTree';

afterEach(cleanup);

const draw = (Chart: React.ComponentType<ChartProps>, data: object[], styles: EditorStyles = {}) =>
  render(<Chart data={data} config={{}} styles={styles} width={600} height={400} />).container;

describe('a mutation lollipop', () => {
  const variants = [{ pos: 10, count: 1 }, { pos: 20, count: 4 }];
  const radii = (styles?: EditorStyles) => [...draw(MutationLollipop, variants, styles).querySelectorAll('.lollipop-head')].map((head) => Number(head.getAttribute('r')));

  it('still shows a higher count with a larger head when the user changes the size', () => {
    const [rare, frequent] = radii({ pointRadius: 8 });
    expect(frequent).toBeGreaterThan(rare);
    expect(rare).toBeGreaterThan(radii()[0]);
  });

  it('keeps a limit above all values inside the plot', () => {
    const line = draw(MutationLollipop, variants, { showThresholds: true, thresholdY: 50 }).querySelector('.threshold')!;
    expect(Number(line.getAttribute('y1'))).toBeGreaterThanOrEqual(0);
  });
});

describe('a heatmap', () => {
  const cells = (count: number) => Array.from({ length: count }, (_, i) => ({ gene: `G${i}`, sample: 'S', value: i }));
  const nameSize = (count: number, yTickFontSize: number) =>
    Number(draw(Heatmap, cells(count), { yTickFontSize }).querySelector('.y-axis .tick text')!.getAttribute('font-size'));

  it('uses the chosen size for its names, but never lets them cover each other', () => {
    expect(nameSize(4, 16)).toBe(16);
    expect(nameSize(30, 16)).toBeLessThan(12);
  });
});

it('a family tree can hide the genotypes, and the ages and diagnoses', () => {
  const people = [{ individualId: 'I-1', sex: 'female', age: '52y', condition: 'Epilepsy', genotype: 'c.1A>G' }];
  expect(draw(PedigreeTree, people).textContent).toMatch(/52y.*Epilepsy.*c\.1A>G/);
  expect(draw(PedigreeTree, people, { showGenotypes: false }).textContent).not.toContain('c.1A>G');
  // A Pedigree PRO file can hide them itself. The setting of the user comes first.
  const canvasData = { nodes: [{ id: '1', type: 'female', x: 0, y: 0, genotype: 'c.2C>T' }], edges: [], settings: { config: { showGenotypes: false } } };
  const fromFile = (styles: EditorStyles) =>
    render(<PedigreeTree data={people} config={{ canvasData: canvasData as never }} styles={styles} width={600} height={400} />).container.textContent;
  expect(fromFile({})).not.toContain('c.2C>T');
  expect(fromFile({ showGenotypes: true })).toContain('c.2C>T');
  const withoutDetails = draw(PedigreeTree, people, { showPhenotypes: false }).textContent;
  expect(withoutDetails).not.toMatch(/52|Epilepsy/);
  expect(withoutDetails).toContain('c.1A>G');
});

it('a mutation without a name gets no empty text', () => {
  const countEmptyTexts = (names: object) => {
    const svg = draw(MutationLollipop, [{ pos: 5, count: 3, ...names }, { pos: 9, count: 3, ...names }]);
    return [...svg.querySelectorAll('text')].filter((text) => text.textContent === '').length;
  };
  expect(countEmptyTexts({})).toBe(countEmptyTexts({ hgvsp: 'R5H' }));
});
