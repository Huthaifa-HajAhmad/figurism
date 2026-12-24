import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { EditorStyles } from '@/lib/figures/types';
import { findMarks } from '../row-marks';
import { EnrichmentDotPlot } from '../renderers/EnrichmentDotPlot';

afterEach(cleanup);

const PATHWAYS = [
  { Description: 'Pathway A', GeneRatio: '30/300', Count: 30, padj: 0.0001 },
  { Description: 'Pathway B', GeneRatio: '15/300', Count: 15, padj: 0.01 },
  { Description: 'Pathway C', GeneRatio: '6/300', Count: 6, padj: 0.2 },
];
const MAPPINGS = { pathway: 'Description', ratio: 'GeneRatio', size: 'Count', significance: 'padj' };

function draw(data: Record<string, unknown>[] = PATHWAYS, styles: EditorStyles = {}, mappings: Record<string, string> = MAPPINGS, size = { width: 700, height: 460 }) {
  const { container } = render(<EnrichmentDotPlot data={data} config={{ mappings }} styles={styles} {...size} />);
  const all = (selector: string) => [...container.querySelectorAll<SVGElement>(selector)];
  return {
    svg: container.querySelector('svg')!,
    dots: all('.enrichment-dot'),
    notes: all('.note').map((note) => note.dataset.text),
    names: all('.y-axis .tick text').map((text) => [...text.querySelectorAll('tspan')].map((line) => line.textContent).join(' ')),
    text: container.textContent!,
    message: container.querySelector('.message')?.textContent,
  };
}
const numbers = (dots: SVGElement[], attribute: string) => dots.map((dot) => Number(dot.getAttribute(attribute)));

it('shows the ratio as the place, the count as the size and the p-value as the color', () => {
  const { dots, names, notes, text } = draw();
  expect(names).toEqual(['Pathway A', 'Pathway B', 'Pathway C']);
  const [xs, ys, radii] = ['cx', 'cy', 'r'].map((attribute) => numbers(dots, attribute));
  expect(xs[0]).toBeGreaterThan(xs[1]);
  // 15/300 lies between 30/300 and 6/300 in the same proportion.
  expect((xs[1] - xs[2]) / (xs[0] - xs[2])).toBeCloseTo((15 - 6) / (30 - 6), 5);
  expect(ys[0]).toBeLessThan(ys[1]);
  expect(radii[0]).toBeGreaterThan(radii[1]);
  expect(radii[1]).toBeGreaterThan(radii[2]);
  expect(new Set(dots.map((dot) => dot.getAttribute('fill'))).size).toBe(3);
  expect(text).toContain('-log10(padj)');
  expect(notes).toEqual([]);
});

it('works without a count and a p-value, and then explains neither of them', () => {
  const { dots, svg } = draw(PATHWAYS, {}, { pathway: 'Description', ratio: 'GeneRatio', size: '', significance: '' });
  expect(new Set(numbers(dots, 'r')).size).toBe(1);
  expect(new Set(dots.map((dot) => dot.getAttribute('fill'))).size).toBe(1);
  expect(svg.querySelector('.size-legend, .color-legend')).toBeNull();
});

it('explains the size with values that the counts really reach', () => {
  const labels = [...draw().svg.querySelectorAll('.size-legend .size-label')].map((label) => Number(label.textContent));
  expect(labels.length).toBeGreaterThan(1);
  expect(Math.min(...labels)).toBeGreaterThanOrEqual(6);
  expect(Math.max(...labels)).toBeLessThanOrEqual(30);
});

it('asks for the columns instead of guessing them', () => {
  expect(draw(PATHWAYS, {}, {}).message).toBe('Choose the columns for the pathway and its gene ratio or score.');
  expect(draw(PATHWAYS, {}, { pathway: 'Description', ratio: 'Description' }).message).toBe('Choose another column: "Description" has no numbers or ratios such as 12/345.');
});

describe('rows that are not drawn', () => {
  it('are counted by their reason', () => {
    const data = [...PATHWAYS, { Description: '', GeneRatio: '3/300', Count: 3, padj: 0.3 }, { Description: 'D', GeneRatio: 'NA', Count: 3, padj: 0.3 }, { Description: 'E', GeneRatio: '3/0', Count: 3, padj: 0.3 }];
    expect(draw(data).notes).toEqual([
      '1 value without a pathway name is left out',
      '2 rows without a usable value in "GeneRatio", "Count" or "padj" are left out',
    ]);
  });

  it('are the least significant ones when there are too many, and the others keep the order of the table', () => {
    const { names, notes, svg } = draw([PATHWAYS[2], PATHWAYS[0], PATHWAYS[1]], { maxPathways: 2 });
    expect(names).toEqual(['Pathway A', 'Pathway B']);
    expect(notes).toEqual(['1 pathway is left out: the figure shows the 2 with the smallest "padj"']);
    expect([...findMarks(svg).keys()]).toEqual([PATHWAYS[0], PATHWAYS[1]]);
  });

  it('are the last ones when no column says which pathways matter', () => {
    const { names, notes } = draw(PATHWAYS, { maxPathways: 2 }, { ...MAPPINGS, significance: '' });
    expect(names).toEqual(['Pathway A', 'Pathway B']);
    expect(notes).toEqual(['1 pathway is left out: the figure shows the first 2 of the table']);
  });

  it('are the ones behind an axis limit, and the marks still know their rows', () => {
    const { svg, notes } = draw(PATHWAYS, { xMin: 0.04 });
    expect([...findMarks(svg).keys()]).toEqual([PATHWAYS[0], PATHWAYS[1]]);
    expect(notes).toEqual(['1 value lies outside the x axis']);
  });
});

it('never draws names on top of each other', () => {
  const many = Array.from({ length: 200 }, (_, i) => ({ Description: `Pathway ${i}`, GeneRatio: `${i + 1}/300`, Count: i, padj: (i + 1) / 1000 }));
  const { dots } = draw(many, { maxPathways: 200 }, MAPPINGS, { width: 320, height: 320 });
  const ys = numbers(dots, 'cy');
  expect(ys.length).toBeGreaterThan(5);
  expect(ys[1] - ys[0]).toBeGreaterThanOrEqual(8);
});

it('keeps the legends on the page of a narrow journal column', () => {
  const { svg, dots } = draw(PATHWAYS, {}, MAPPINGS, { width: 300, height: 300 });
  const plotTop = Number(/,([\d.]+)\)/.exec(svg.querySelector('g')!.getAttribute('transform')!)![1]);
  expect(svg.querySelector('.size-legend')!.parentElement!.getAttribute('transform')).toMatch(/,-\d/);
  expect(plotTop).toBeGreaterThan(80);
  expect(Math.max(...numbers(dots, 'cx'))).toBeGreaterThan(80);
});

it('leaves out more pathways when many notes make the plot lower', () => {
  const many = Array.from({ length: 40 }, (_, i) => ({ Description: i === 39 ? '' : `Pathway ${i}`, GeneRatio: i === 38 ? 'NA' : `${i + 1}/300`, Count: i, padj: i / 1000 }));
  const { dots, notes } = draw(many, { maxPathways: 40 }, MAPPINGS, { width: 300, height: 300 });
  expect(notes.length).toBeGreaterThanOrEqual(4);
  const ys = numbers(dots, 'cy');
  expect(ys[1] - ys[0]).toBeGreaterThanOrEqual(8);
  expect(notes).toContain(`${38 - dots.length} pathways are left out: the figure shows the ${dots.length} with the smallest "padj"`);
});

describe('long names', () => {
  const long = 'positive regulation of transcription by RNA polymerase II in response to stress';
  it('get several lines', () => {
    const { names, notes } = draw([{ ...PATHWAYS[0], Description: long }, PATHWAYS[1]]);
    expect(names[0]).toBe(long);
    expect(notes).toEqual([]);
  });

  it('are shortened when the rows are too low, and the figure says so', () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ ...PATHWAYS[0], Description: `${i} ${long}` }));
    const { names, notes } = draw(many, {}, MAPPINGS, { width: 320, height: 260 });
    expect(names[0]).toMatch(/^0 positive.*…$/);
    expect(notes.some((note) => /names are shortened/.test(note!))).toBe(true);
  });
});

describe('a p-value of 0', () => {
  it('is not mixed up with a very small one', () => {
    const { notes } = draw([{ ...PATHWAYS[0], padj: 1e-315 }, PATHWAYS[1]]);
    expect(notes).toEqual([]);
  });

  it('gets the color of the smallest real p-value, and the figure says so', () => {
    const { dots, notes } = draw([{ ...PATHWAYS[0], padj: 0 }, { ...PATHWAYS[1], padj: 0.001 }, PATHWAYS[2]]);
    expect(dots[0].getAttribute('fill')).toBe(dots[1].getAttribute('fill'));
    expect(dots[0].getAttribute('fill')).not.toBe(dots[2].getAttribute('fill'));
    expect(notes).toEqual(['1 value of 0 in "padj" has the color of the smallest other value']);
  });

  it('gives no color scale when there is nothing else', () => {
    const { svg, notes } = draw(PATHWAYS.map((row) => ({ ...row, padj: 0 })));
    expect(svg.querySelector('.color-legend')).toBeNull();
    expect(notes).toEqual(['No color scale: every value in "padj" is 0']);
  });
});

it('takes logarithms as they are', () => {
  const { text } = draw(PATHWAYS.map((row, i) => ({ ...row, neg_log10_p: 5 - i })), {}, { ...MAPPINGS, significance: 'neg_log10_p' });
  expect(text).toContain('neg_log10_p');
  expect(text).not.toContain('-log10(neg');
});

describe('one narrow column of AJHG', () => {
  const drawNarrow = (data: Record<string, unknown>[], styles: EditorStyles = {}) => {
    const { container } = render(<EnrichmentDotPlot data={data} config={{ mappings: MAPPINGS }} styles={styles} width={300.9} height={300.9} journalPreset="ajhg" />);
    return container.querySelector('svg')!;
  };
  const twenty = Array.from({ length: 20 }, (_, i) => ({ Description: `Pathway ${i}`, GeneRatio: `${i + 1}/100`, Count: i + 1, padj: (i + 1) / 1000 }));

  it.each([[{}], [{ xMin: 0.05 }]])('keeps every row as high as its text, with all notes (%j)', (styles) => {
    const svg = drawNarrow(twenty, { maxPathways: 20, ...styles });
    const places = [...svg.querySelectorAll('.y-axis .tick')].map((tick) => Number(/,([\d.]+)\)/.exec(tick.getAttribute('transform')!)![1]));
    expect(places.length).toBeGreaterThan(3);
    expect(places[1] - places[0]).toBeGreaterThanOrEqual(10 * 1.15);
  });

  const barWidth = (svg: Element) => Number(svg.querySelector('.color-legend rect')!.getAttribute('width'));
  const colorPlace = (svg: Element) => /translate\(([-\d.]+),([-\d.]+)\)/.exec(svg.querySelector('.color-legend')!.parentElement!.getAttribute('transform')!)!.slice(1).map(Number);

  it.each([[[1000000, 2000000, 4000000]], [[1234.5678, 1234.5679, 1234.5679]]])('puts the color legend below long numbers (%j)', (counts) => {
    const svg = drawNarrow(PATHWAYS.map((row, i) => ({ ...row, Count: counts[i] })));
    const [left, top] = colorPlace(svg);
    expect(left).toBe(0);
    expect(top).toBeGreaterThan(30);
    expect(barWidth(svg)).toBeGreaterThan(2);
  });

  it('keeps both legends in one line when they fit', () => {
    const [left, top] = colorPlace(drawNarrow(PATHWAYS));
    expect(left).toBeGreaterThan(50);
    expect(top).toBe(0);
  });
});

it('does not blame the ratio when another column has no usable value', () => {
  expect(draw(PATHWAYS.map((row) => ({ ...row, Count: 'NA' }))).message).toBe('No row has a pathway name and usable numbers in "GeneRatio", "Count" and "padj".');
  expect(draw(PATHWAYS.map((row) => ({ ...row, Description: '' })), {}, { ...MAPPINGS, size: '', significance: '' }).message)
    .toBe('No row has a pathway name and usable numbers in "GeneRatio".');
});
