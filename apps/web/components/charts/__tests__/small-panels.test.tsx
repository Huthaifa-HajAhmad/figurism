import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { BarChart } from '../renderers/BarChart';

afterEach(cleanup);

const data = [{ g: 'a', v: 100 }, { g: 'b', v: 40 }];
const draw = (height: number, title = '') =>
  render(<BarChart data={data} config={{ title, mappings: { x: 'g', y: 'v' } }} width={340} height={height} />).container;

it('shows fewer numbers on the y axis when the plot is low, so that they do not cover each other', () => {
  const container = draw(170);
  const tops = [...container.querySelectorAll('.y-axis .tick')].map((tick) => Number(/,([\d.]+)\)/.exec(tick.getAttribute('transform')!)![1]));
  expect(tops.length).toBeGreaterThan(1);
  expect(Math.abs(tops[0] - tops[1])).toBeGreaterThanOrEqual(11);
  expect(container.querySelectorAll('.grid .tick')).toHaveLength(tops.length);
  cleanup();
  expect(draw(400).querySelectorAll('.y-axis .tick').length).toBeGreaterThan(tops.length);
});

it('makes a long title smaller, so that it leaves room for the panel letter', () => {
  const sizeOf = (title: string) => {
    const node = [...draw(300, title).querySelectorAll('text')].find((text) => text.textContent === title)!;
    cleanup();
    return Number(node.getAttribute('font-size'));
  };
  expect(sizeOf('Short')).toBe(16);
  const long = 'Kaplan-Meier Survival Curve (example)';
  expect(sizeOf(long)).toBeLessThan(16);
  expect(sizeOf(long)).toBeGreaterThanOrEqual(9);
});
