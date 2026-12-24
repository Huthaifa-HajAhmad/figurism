import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { BarChart } from '../renderers/BarChart';
import { ForestPlot } from '../renderers/ForestPlot';
import { KaplanMeier } from '../renderers/KaplanMeier';
import { ScatterPlot } from '../renderers/ScatterPlot';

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
  expect(sizeOf('Short')).toBe(12);
  const long = 'Kaplan-Meier Survival Curve (example)';
  expect(sizeOf(long)).toBeLessThan(16);
  expect(sizeOf(long)).toBeGreaterThanOrEqual(9);
});

describe('a figure for one journal column (85 mm)', () => {
  const size = { width: 321, height: 321 };
  const textsOf = (container: HTMLElement, selector: string) => [...container.querySelectorAll(selector)].map((node) => node.textContent!);
  const startOfPlot = (container: HTMLElement) =>
    /translate\(([\d.]+),([\d.]+)\)/.exec(container.querySelector('svg > g')!.getAttribute('transform')!)!.slice(1).map(Number);

  it('has room for all notes between the title and the plot', () => {
    const rows = [{ g: 'a', v: 1 }, { g: 'a', v: 3 }, { g: 'b', v: 4 }, { g: 'b', v: 5 }, { g: '', v: 5 }, { g: '', v: 5 }];
    const { container } = render(
      <BarChart data={rows} config={{ title: 'Response', mappings: { x: 'g', y: 'v' } }} styles={{ errorBars: 'sem' }} {...size} />
    );
    const title = [...container.querySelectorAll('svg > text')].find((node) => node.textContent === 'Response')!;
    const lines = [...container.querySelectorAll('.note tspan')].map((line) => startOfPlot(container)[1] + Number(line.getAttribute('y')));
    expect(lines.length).toBeGreaterThanOrEqual(2);
    expect(Math.min(...lines) - 8).toBeGreaterThan(Number(title.getAttribute('y')));
    expect(Math.max(...lines)).toBeLessThan(startOfPlot(container)[1]);
  });

  it('breaks a long note into lines that fit', () => {
    const rows = [{ time: 5, event: 1, group: 'Placebo' }, { time: 30, event: 1, group: 'Treated' }, { time: 7, event: 1, group: '' }];
    const { container } = render(<KaplanMeier data={rows} config={{}} {...size} />);
    const lines = textsOf(container, '.note tspan');
    expect(lines.join(' ')).toBe('1 patient without a time, event or group is left out');
    const [left] = startOfPlot(container);
    const right = left + Number(container.querySelector('.note tspan')!.getAttribute('x'));
    for (const line of lines) expect(right - line.length * 6).toBeGreaterThanOrEqual(0);
  });

  /** The numbers below the axis, with their distance and a careful guess of their width. */
  const expectRoom = (container: HTMLElement) => {
    const ticks = [...container.querySelectorAll('.x-axis .tick')];
    const places = ticks.map((tick) => Number(/translate\(([\d.]+)/.exec(tick.getAttribute('transform')!)![1]));
    const widest = Math.max(...ticks.map((tick) => tick.textContent!.length)) * 6;
    expect(ticks.length).toBeGreaterThan(1);
    expect(places[1] - places[0]).toBeGreaterThan(widest);
  };

  it('has fewer numbers on the x axis, so that they do not cover each other', () => {
    const rows = [{ x: 12000, y: 3 }, { x: 88000, y: 9 }];
    expectRoom(render(<ScatterPlot data={rows} config={{ mappings: { x: 'x', y: 'y' } }} {...size} />).container);
  });

  it('has as many numbers at risk as numbers on the axis', () => {
    const rows = [5, 8, 12, 20, 24, 30].map((time, i) => ({ time, event: 1, group: i < 3 ? 'Placebo' : 'Treated' }));
    const { container } = render(<KaplanMeier data={rows} config={{}} {...size} />);
    expectRoom(container);
    expect(textsOf(container, '.risk-row')).toHaveLength(2);
    expect(container.querySelectorAll('.risk-row:last-child text')).toHaveLength(container.querySelectorAll('.x-axis .tick').length + 1);
  });

  it('shows the whole confidence intervals of a forest plot', () => {
    const rows = [{ study: 'Overall Pooled Effect', effect: 1.48, ci_lower: 1.24, ci_upper: 1.76 }];
    const { container } = render(<ForestPlot data={rows} config={{}} {...size} />);
    const result = [...container.querySelectorAll('text')].find((node) => node.textContent === '1.48 (1.24–1.76)')!;
    const end = startOfPlot(container)[0] + Number(result.getAttribute('x')) + result.textContent!.length * Number(result.getAttribute('font-size')) * 0.6;
    expect(end).toBeLessThanOrEqual(321);
  });

  it('tilts the names of bars when the legend leaves them too little room', () => {
    const rows = ['Control', 'Drug 10uM', 'Drug 50uM'].flatMap((dose) => ['Wild type', 'Knockout'].map((type) => ({ dose, type, v: 1 })));
    const { container } = render(<BarChart data={rows} config={{ mappings: { x: 'dose', y: 'v', group: 'type' } }} {...size} />);
    expect(container.querySelector('.x-axis .tick text')!.getAttribute('transform')).toContain('rotate');
  });
});
