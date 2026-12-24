import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { EditorStyles } from '@/lib/figures/types';
import { findNames } from '../movable-parts';
import { findMarks } from '../row-marks';
import { EmbeddingPlot } from '../renderers/EmbeddingPlot';

afterEach(cleanup);

const SAMPLES = [
  { PC1: -4, PC2: 1, tissue: 'Liver', sample: 'S1' },
  { PC1: -3, PC2: -2, tissue: 'Liver', sample: 'S2' },
  { PC1: 5, PC2: 0.5, tissue: 'Lung', sample: 'S3' },
];
const MAPPINGS = { dim1: 'PC1', dim2: 'PC2', color: 'tissue', label: 'sample' };

function draw(data: Record<string, unknown>[] = SAMPLES, styles: EditorStyles = {}, mappings: Record<string, string> = MAPPINGS) {
  const { container } = render(<EmbeddingPlot data={data} config={{ mappings }} styles={styles} width={600} height={400} />);
  const texts = (selector: string) => [...container.querySelectorAll<SVGElement>(selector)];
  return {
    svg: container.querySelector('svg')!,
    titles: texts('.axis-title').map((title) => title.textContent),
    notes: texts('.note').map((note) => note.dataset.text),
    points: texts('circle.point'),
    message: container.querySelector('.message')?.textContent,
  };
}

it('draws the coordinates of the table and names the groups', () => {
  const { points, titles, svg, notes } = draw();
  expect(points).toHaveLength(3);
  expect(titles).toEqual(['PC1', 'PC2']);
  expect([...svg.querySelectorAll('.legend-item')].map((item) => item.textContent)).toEqual(['Liver', 'Lung']);
  expect(points[0].getAttribute('fill')).toBe(points[1].getAttribute('fill'));
  expect(points[0].getAttribute('fill')).not.toBe(points[2].getAttribute('fill'));
  expect(notes).toEqual([]);
});

it('asks for the columns instead of guessing them', () => {
  expect(draw(SAMPLES, {}, {}).message).toBe('Choose the two columns with the coordinates, such as PC1 and PC2.');
});

describe('the explained variance', () => {
  const withVariance = (name: string, values: unknown[]) => SAMPLES.map((row, i) => ({ ...row, [name]: values[i] }));
  const titleFor = (name: string, values: unknown[]) => {
    const { titles, notes } = draw(withVariance(name, values), {}, { ...MAPPINGS, dim1Variance: name });
    return { title: titles[0], notes };
  };

  it('is not shown when the table does not hold it', () => {
    expect(draw().titles.join()).not.toMatch(/%|variance/);
  });

  it('comes from its column', () => {
    expect(titleFor('PC1_variance_percent', [45.23, 45.23, 45.23])).toEqual({ title: 'PC1 (45.2% of variance)', notes: [] });
    expect(titleFor('PC1_variance_ratio', [0.4523, 0.4523, null]).title).toBe('PC1 (45.2% of variance)');
    expect(titleFor('PC1_variance', [45.23, 45.23, 45.23]).title).toBe('PC1 (45.2% of variance)');
  });

  it('is shown as it is when nobody can tell whether it is a share or a percentage', () => {
    expect(titleFor('PC1_variance', [0.45, 0.45, 0.45]).title).toBe('PC1 (explained variance 0.45)');
  });

  it('is left out, with a reason, when the column has several values or an impossible one', () => {
    expect(titleFor('PC1_variance', [45, 45, 12])).toEqual({ title: 'PC1', notes: ['No explained variance: "PC1_variance" has different values'] });
    expect(titleFor('PC1_variance', [145, 145, 145])).toEqual({ title: 'PC1', notes: ['No explained variance: "PC1_variance" is not between 0 and 100%'] });
    expect(titleFor('PC1_variance', ['NA', null, ''])).toEqual({ title: 'PC1', notes: ['No explained variance: "PC1_variance" has no numbers'] });
  });
});

it('draws points without a group in grey and says so', () => {
  const { points, notes, svg } = draw([{ ...SAMPLES[0], tissue: '' }, ...SAMPLES.slice(1)]);
  expect(points[0].getAttribute('fill')).toBe('#BDC3C7');
  expect(notes).toEqual(['1 point without a name in "tissue" is grey']);
  expect(svg.querySelectorAll('.legend-item')).toHaveLength(2);
});

it('does not mention a grey point that lies outside the axis', () => {
  const { points, notes } = draw([...SAMPLES, { PC1: 100, PC2: 0, tissue: '', sample: 'S4' }], { xMax: 10 });
  expect(points).toHaveLength(3);
  expect(notes).toEqual(['1 value lies outside the x axis']);
});

describe('the sample names', () => {
  it('are written on request, and the user can move them', () => {
    const namesOf = (svg: SVGSVGElement) => findNames(svg).map(({ element }) => element.textContent);
    expect(namesOf(draw().svg)).toEqual([]);
    const { svg } = draw(SAMPLES, { showNames: true });
    expect(namesOf(svg)).toEqual(['S1', 'S2', 'S3']);
    const moved = findNames(draw(SAMPLES, { showNames: true, nameOffsets: { S1: [50, 20] } }).svg)[0];
    expect(Number(moved.element.getAttribute('x'))).toBeCloseTo(moved.name.point[0] + 50);
  });

  it('do not run into the legend', () => {
    const { svg } = draw([...SAMPLES, { ...SAMPLES[2], PC1: 5.9, sample: 'S4' }], { showNames: true });
    const last = findNames(svg).find(({ element }) => element.textContent === 'S4')!;
    expect(last.element.getAttribute('text-anchor')).toBe('end');
  });

  it('are not written twice for a pinned sample', () => {
    const annotations = [{ id: 'p', type: 'callout' as const, featureId: 'S1', dx: 20, dy: -20 }];
    const { container } = render(<EmbeddingPlot data={SAMPLES} config={{ mappings: MAPPINGS }} styles={{ showNames: true }} annotations={annotations} width={600} height={400} />);
    expect([...container.querySelectorAll('text')].filter((text) => text.textContent === 'S1')).toHaveLength(1);
  });

  it('are left out with a reason when there is no column, or when they would cover the figure', () => {
    expect(draw(SAMPLES, { showNames: true }, { ...MAPPINGS, label: '' }).notes).toEqual(['No names: choose a column for the sample name']);
    const many = Array.from({ length: 51 }, (_, i) => ({ PC1: i, PC2: i, tissue: 'Liver', sample: `S${i}` }));
    const { svg, notes } = draw(many, { showNames: true });
    expect(findNames(svg)).toEqual([]);
    expect(notes).toEqual(['No names: there are more than 50 points']);
  });
});

it('keeps the connection to the table when an axis limit hides rows', () => {
  const { svg, notes } = draw(SAMPLES, { xMin: -3.5 });
  expect([...findMarks(svg).keys()]).toEqual([SAMPLES[1], SAMPLES[2]]);
  expect(notes).toEqual(['1 value lies outside the x axis']);
});
