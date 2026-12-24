import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { EditorStyles } from '@/lib/figures/types';
import { spreadPoints } from '@/lib/charts/spread-points';
import { BarChart } from '../renderers/BarChart';
import { BoxPlot } from '../renderers/BoxPlot';
import { ViolinPlot } from '../renderers/ViolinPlot';

const row = (group: string, value: unknown) => ({ group, value });
const values = [...[1, 2, 2, 2, 9].map((value) => row('A', value)), ...[4, 5, 6].map((value) => row('B', value)), row('B', null)];
const CHARTS = [
  ['bar', BarChart, { x: 'group', y: 'value' }],
  ['box', BoxPlot, { x: 'group', y: 'value' }],
  ['violin', ViolinPlot, { group: 'group', value: 'value' }],
] as const;

function draw(Chart: (typeof CHARTS)[number][1], mappings: object, styles: EditorStyles = { showPoints: true }, data: object[] = values) {
  const { container } = render(<Chart data={data} config={{ mappings }} styles={styles} width={400} height={400} />);
  const ticks = [...container.querySelectorAll('.y-axis .tick')].map((tick) => ({
    value: Number(tick.textContent!.replace('−', '-')),
    // D3 moves each tick by half a pixel, so that its line looks sharp.
    y: Number(tick.getAttribute('transform')!.match(/,([-\d.]+)/)![1]) - 0.5,
  }));
  const [a, b] = ticks;
  const valueAt = (y: number) => a.value + ((y - a.y) / (b.y - a.y)) * (b.value - a.value);
  const points = [...container.querySelectorAll('.single-value')].map((point) => ({
    x: Number(point.getAttribute('cx')), value: valueAt(Number(point.getAttribute('cy'))),
  }));
  return { container, points, notes: [...container.querySelectorAll<SVGElement>('.note')].map((note) => note.dataset.text!).join('\n') };
}

describe.each(CHARTS)('a %s chart with single values', (_name, Chart, mappings) => {
  it('has one point for every value, at the height of the value', () => {
    const { points } = draw(Chart, mappings);
    const drawn = points.map(({ value }) => Math.round(value * 100) / 100).sort((a, b) => a - b);
    expect(drawn).toEqual([1, 2, 2, 2, 4, 5, 6, 9]);
  });

  it('shows equal values next to each other', () => {
    const places = draw(Chart, mappings).points.filter(({ value }) => Math.abs(value - 2) < 0.01).map(({ x }) => Math.round(x));
    expect(new Set(places).size).toBe(3);
  });

  it('has no points until the user switches them on', () => {
    expect(draw(Chart, mappings, {}).points).toEqual([]);
  });
});

it('a box chart does not draw an outlier twice', () => {
  const [, Chart, mappings] = CHARTS[1];
  expect(draw(Chart, mappings, {}).container.querySelectorAll('.outlier')).toHaveLength(2);
  expect(draw(Chart, mappings).container.querySelectorAll('.outlier')).toHaveLength(0);
});

it('a violin chart shows median and quartiles as lines that points cannot hide', () => {
  const [, Chart, mappings] = CHARTS[2];
  const { container } = draw(Chart, mappings);
  expect(container.querySelectorAll('.quartile')).toHaveLength(6);
  const pair = draw(Chart, mappings, { showPoints: true }, [row('C', 1), row('C', 2)]).container;
  expect([pair.querySelectorAll('.quartile').length, pair.querySelectorAll('circle').length]).toEqual([0, 2]);
});

it('a bar chart says when there are no single values behind the bars', () => {
  const [, Chart, mappings] = CHARTS[0];
  const { points, notes } = draw(Chart, mappings, { showPoints: true }, [row('A', 3), row('B', 5)]);
  expect(points).toEqual([]);
  expect(notes).toContain('No single values: every bar has one value');
});

it('the points of grouped bars stand over their own bar', () => {
  const data = [1, 2, 3].flatMap((value) => [{ dose: 'low', arm: 'x', value }, { dose: 'low', arm: 'y', value: value + 5 }]);
  const { container, points } = draw(BarChart, { x: 'dose', y: 'value', group: 'arm' }, { showPoints: true }, data);
  const [first, second] = [...container.querySelectorAll('.bar')].map((bar) => ({ from: Number(bar.getAttribute('x')), width: Number(bar.getAttribute('width')) }));
  for (const { x, value } of points) {
    const bar = value < 4 ? first : second;
    expect(x).toBeGreaterThan(bar.from);
    expect(x).toBeLessThan(bar.from + bar.width);
  }
});

describe('the places of points', () => {
  const RADIUS = 3;
  const distances = (heights: number[], offsets: number[]) =>
    heights.flatMap((y, i) => heights.slice(i + 1).map((other, j) => Math.hypot(other - y, offsets[i + 1 + j] - offsets[i])));

  it('do not touch while there is room, and stay in the middle when they are alone', () => {
    const heights = [10, 11, 12, 13, 50, 90, 90, 90];
    const offsets = spreadPoints(heights, RADIUS, 60);
    expect(Math.min(...distances(heights, offsets))).toBeGreaterThanOrEqual(2 * RADIUS - 0.01);
    expect(offsets[4]).toBe(0);
  });

  it('stay inside their width and differ, also for many equal values', () => {
    for (const count of [40, 5000]) {
      const offsets = spreadPoints(Array(count).fill(10), RADIUS, 30);
      expect(Math.max(...offsets.map(Math.abs))).toBeLessThanOrEqual(15);
      expect(new Set(offsets).size).toBeGreaterThan(Math.min(count, 1000) * 0.6);
    }
  });
});
