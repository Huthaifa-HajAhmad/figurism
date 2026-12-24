import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { EditorStyles } from '@/lib/figures/types';
import { ChartRenderer } from '../ChartRenderer';

const rows = [['A', 1, 2], ['A', 2, 3], ['A', 3, 4], ['A', 4, 100], ['B', 5, 20], ['B', 6, 30], ['B', 7, 40]].map(([g, x, y]) => ({ g, x, y }));
const MAPPINGS: Record<string, Record<string, string>> = {
  'bar-chart': { x: 'g', y: 'y' }, 'box-plot': { x: 'g', y: 'y' }, 'violin-plot': { group: 'g', value: 'y' },
  'scatter-plot': { x: 'x', y: 'y', color: 'g' }, 'line-chart': { x: 'x', y: 'y', color: 'g' },
};

async function draw(templateId: string, styles: EditorStyles, data: object[] = rows, mappings = MAPPINGS[templateId]) {
  const { container } = render(<ChartRenderer templateId={templateId} data={data} config={{ mappings }} styles={styles} width={500} height={400} />);
  // The page loads the code of a chart when it is needed.
  await waitFor(() => { if (!container.querySelector('svg text')) throw new Error('not drawn yet'); });
  const all = (selector: string) => [...container.querySelectorAll<SVGElement>(selector)];
  return {
    all,
    notes: all('.note').map((note) => note.dataset.text).join('\n'),
    message: container.querySelector('.message')?.textContent ?? '',
    yTicks: all('.y-axis .tick').map((tick) => tick.textContent!).filter(Boolean),
    xTicks: all('.x-axis .tick').map((tick) => tick.textContent!).filter(Boolean),
  };
}

describe('limits of an axis', () => {
  it.each(['scatter-plot', 'line-chart'])('hide points and say so: %s', async (id) => {
    const { all, notes, yTicks } = await draw(id, { yMax: 50 });
    expect(notes).toContain('1 value lies outside the y axis');
    expect(yTicks.at(-1)).toBe('50');
    expect(all('circle')).toHaveLength(6);
  });

  it.each(['box-plot', 'violin-plot'])('do not change the calculation: %s', async (id) => {
    const { notes, all } = await draw(id, { yMax: 50, showPoints: true });
    expect(notes).toContain('1 value lies outside the y axis, but still counts in the summary');
    expect(all('.single-value')).toHaveLength(6);
  });

  it('cut the bars that are longer, and a bar always starts at 0', async () => {
    const { all, notes, yTicks } = await draw('bar-chart', { yMin: 10, yMax: 20 });
    expect(yTicks[0]).toBe('0');
    expect(yTicks.at(-1)).toBe('20');
    expect(notes).toContain('Bars start at 0, so the y axis includes 0');
    expect(notes).toContain('2 bars reach over the end of the y axis');
    expect(all('[clip-path] .bar')).toHaveLength(2);
  });

  it('work for the x axis too', async () => {
    const { notes, xTicks } = await draw('scatter-plot', { xMin: 0, xMax: 5 });
    expect(notes).toContain('2 values lie outside the x axis');
    expect([xTicks[0], xTicks.at(-1)].map(Number)).toEqual([0, 5]);
  });

  it('of the x axis need numbers on a line chart', async () => {
    const data = [{ x: 'Week 1', y: 1 }, { x: 'Week 2', y: 2 }];
    expect((await draw('line-chart', { xMax: 1 }, data, { x: 'x', y: 'y' })).notes).toContain('The limits and the scale of the x axis need a column with numbers');
  });

  it('work for a volcano and a Manhattan plot', async () => {
    const genes = [{ gene: 'a', fc: 1, p: 1e-20 }, { gene: 'b', fc: -8, p: 0.01 }];
    const volcano = await draw('volcano-plot', { yMax: 10, xMin: -5, xMax: 5 }, genes, { x: 'fc', y: 'p', label: 'gene' });
    expect(volcano.notes).toContain('1 value lies outside the y axis');
    expect(volcano.notes).toContain('1 value lies outside the x axis');
    expect(volcano.all('circle')).toHaveLength(0);
    const variants = [{ chr: 1, pos: 5, p: 1e-50 }, { chr: 1, pos: 9, p: 0.01 }];
    const manhattan = await draw('manhattan-plot', { yMax: 20 }, variants, { chromosome: 'chr', position: 'pos', pvalue: 'p' });
    expect(manhattan.notes).toContain('1 value lies outside the y axis');
    expect(manhattan.all('circle')).toHaveLength(1);
  });

  it('are absent by default, so nothing is cut', async () => {
    for (const id of Object.keys(MAPPINGS)) {
      const { all, notes } = await draw(id, {});
      expect(all('[clip-path]')).toHaveLength(0);
      expect(notes).not.toContain('axis');
    }
  });
});

describe('a log scale', () => {
  it.each(['scatter-plot', 'line-chart', 'box-plot', 'violin-plot'])('is drawn, or refused when a value is 0: %s', async (id) => {
    expect((await draw(id, { yScale: 'log' })).yTicks).toEqual(expect.arrayContaining(['10', '100']));
    const { message, all } = await draw(id, { yScale: 'log' }, [...rows, { g: 'B', x: 8, y: 0 }]);
    expect(message).toMatch(/log scale cannot show 0/);
    expect(all('circle')).toHaveLength(0);
  });

  it('gives a violin the shape of the logarithms', async () => {
    const symmetric = [1, 10, 10, 100].map((y) => ({ g: 'A', y }));
    const path = (await draw('violin-plot', { yScale: 'log' }, symmetric, { group: 'g', value: 'y' })).all('.violin')[0].getAttribute('d')!;
    const points = path.match(/[-\d.]+,[-\d.]+/g)!.map((pair) => pair.split(',').map(Number));
    const half = points.slice(0, points.length / 2);
    // The logarithms 0, 1, 1, 2 lie evenly around 1, so the outline is the same above and below.
    half.forEach(([x], i) => expect(x).toBeCloseTo(half[half.length - 1 - i][0], 1));
  });
});

describe('the order and the colours of groups', () => {
  const COLORED: [string, Record<string, string>, string, string][] = [
    ['box-plot', MAPPINGS['box-plot'], 'x', '.box rect'],
    ['violin-plot', MAPPINGS['violin-plot'], 'group', '.violin'],
    ['bar-chart', MAPPINGS['bar-chart'], 'x', '.bar'],
  ];

  it.each(COLORED)('follow the user: %s', async (id, mappings, slot, marks) => {
    const { all, xTicks } = await draw(id, { nameOrder: { [slot]: ['B', 'A'] }, ownColors: { B: '#123456' } }, rows, mappings);
    expect(xTicks).toEqual(['B', 'A']);
    expect(all(marks).map((mark) => mark.getAttribute('fill'))).toContain('#123456');
  });

  it.each([
    ['scatter-plot', MAPPINGS['scatter-plot'], 'color'],
    ['line-chart', MAPPINGS['line-chart'], 'color'],
    ['radar-comparison', { axis: 'x', series: 'g', value: 'y' }, 'series'],
    ['composition-breakdown', { category: 'x', segment: 'g', value: 'y' }, 'segment'],
    ['kaplan-meier', { time: 'x', event: 'e', group: 'g' }, 'group'],
  ])('change the legend: %s', async (id, mappings, slot) => {
    const data = rows.map((row, i) => ({ ...row, x: id === 'radar-comparison' ? `m${i % 3}` : row.x, e: i % 2 }));
    const { all } = await draw(id, { nameOrder: { [slot]: ['B', 'A'] }, ownColors: { B: '#123456' } }, data, mappings as Record<string, string>);
    const legend = all('.legend-item');
    expect(legend.map((item) => item.textContent![0])).toEqual(['B', 'A']);
    expect(legend[0].querySelector('line')!.getAttribute('stroke')).toBe('#123456');
  });

  it('of the bars inside each category follow the user too', async () => {
    const data = [{ d: 'low', g: 'A', y: 1 }, { d: 'high', g: 'A', y: 2 }, { d: 'high', g: 'B', y: 3 }];
    const { all, xTicks } = await draw('bar-chart', { nameOrder: { x: ['high'], group: ['B', 'A'] } }, data, { x: 'd', y: 'y', group: 'g' });
    expect(xTicks).toEqual(['high', 'low']);
    expect(all('.legend-item').map((item) => item.textContent)).toEqual(['B', 'A']);
  });
});

it('a pin is not drawn when its point is outside the plot', async () => {
  const pin = { id: 'p', type: 'callout' as const, featureId: 'Outlier', xVal: 4, yVal: 100 };
  const pins = async (styles: EditorStyles) => {
    const { container } = render(<ChartRenderer templateId="scatter-plot" data={rows} config={{ mappings: MAPPINGS['scatter-plot'] }} styles={styles} annotations={[pin]} width={500} height={400} />);
    await waitFor(() => { if (!container.querySelector('svg text')) throw new Error('not drawn yet'); });
    return container.querySelectorAll('.annotation-callout').length;
  };
  expect(await pins({})).toBe(1);
  expect(await pins({ yMax: 50 })).toBe(0);
});

it('a cut bar chart keeps a fitting lower end and its counts inside the plot', async () => {
  const values = [['A', 500], ['A', 900], ['A', 20], ['B', 10], ['B', 30]].map(([g, y]) => ({ g, y }));
  const { all, yTicks } = await draw('bar-chart', { yMax: 100, errorBars: 'sem' }, values);
  expect(yTicks[0]).toBe('0');
  expect(all('.bar-n').map((label) => label.textContent)).toEqual(['3', '2']);
  for (const label of all('.bar-n')) expect(Number(label.getAttribute('y'))).toBeGreaterThanOrEqual(9);
});

it('a line chart refuses a log scale for a negative value that hides in a mean', async () => {
  const values = [{ x: 1, y: -5 }, { x: 1, y: 15 }, { x: 2, y: 10 }];
  expect((await draw('line-chart', { yScale: 'log' }, values, { x: 'x', y: 'y' })).message).toContain('"y" has 1');
});

it.each([
  ['box-plot', 'Quartiles and whiskers are calculated from the logarithms'],
  ['violin-plot', 'Quartiles are calculated from the logarithms'],
])('says that the quartiles belong to the logarithms: %s', async (id, note) => {
  expect((await draw(id, { yScale: 'log' })).notes).toContain(note);
  expect((await draw(id, {})).notes).not.toContain('logarithms');
});

it('a box plot draws the box and the whiskers that belong to the logarithms', async () => {
  // Without logarithms, 10000 would be an outlier. With them it ends the whisker, and 0.0001 is the only outlier.
  const values = [0.0001, 10, 100, 1000, 10000].map((y) => ({ g: 'A', y }));
  const { all } = await draw('box-plot', { yScale: 'log' }, values);
  const box = all('rect').find((rect) => Number(rect.getAttribute('height')) > 10 && rect.getAttribute('stroke'))!;
  const [top, height] = ['y', 'height'].map((name) => Number(box.getAttribute(name)));
  const outliers = all('circle').map((circle) => Number(circle.getAttribute('cy')));
  expect(outliers).toHaveLength(1);
  // The box covers two powers of ten, and the outlier lies five powers of ten below it.
  expect((outliers[0] - (top + height)) / height).toBeCloseTo(2.5, 1);
});

it('a group with the name "constructor" gets a colour of the palette', async () => {
  const { all } = await draw('bar-chart', { ownColors: { A: '#123456' } }, [{ g: 'A', y: 1 }, { g: 'constructor', y: 2 }]);
  expect(all('.bar').map((bar) => bar.getAttribute('fill'))).toEqual(['#123456', expect.stringMatching(/^#[0-9A-F]{6}$/i)]);
});

it.each([
  ['bar-chart', 'x', { x: 'g', group: 'g', y: 'y' }],
  ['composition-breakdown', 'category', { category: 'g', segment: 'g', value: 'y' }],
])('%s: one order moves names and colours together when both roles use the same column', async (id, slot, mappings) => {
  const data = [{ g: 'A', y: 1 }, { g: 'B', y: 2 }];
  const shapes = ({ all }: Awaited<ReturnType<typeof draw>>) => all('svg [fill]').map((shape) => ['fill', 'x', 'y', 'height', 'd'].map((name) => shape.getAttribute(name)).join()).sort();
  const ordered = await draw(id, { nameOrder: { [slot]: ['B', 'A'] } }, data, mappings as Record<string, string>);
  const reversed = await draw(id, {}, [...data].reverse(), mappings as Record<string, string>);
  expect(ordered.xTicks).toEqual(['B', 'A']);
  expect(shapes(ordered)).toEqual(shapes(reversed));
});
