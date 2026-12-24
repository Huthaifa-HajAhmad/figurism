import { describe, expect, it } from 'vitest';
import { describeOutside, planAxis } from '../value-axis';

const plan = (values: number[], styles = {}) => planAxis('y', styles, { column: 'dose', values });
const domain = (values: number[], styles = {}) => plan(values, styles).createScale([0, 100]).domain();

describe('a number axis', () => {
  it('follows the values, with round ends, until the user sets one', () => {
    expect(domain([1.2, 9.7])).toEqual([1, 10]);
    // The other end is rounded for the part that is shown, here in steps of 5.
    expect(domain([1.2, 9.7], { yMax: 25 })).toEqual([0, 25]);
    expect(domain([1.2, 9.7], { yMin: -3, yMax: 7.5 })).toEqual([-3, 7.5]);
  });

  it('knows which values the limits hide', () => {
    const { isOutside, hasLimits } = plan([1, 5, 9], { yMin: 1, yMax: 8 });
    expect([1, 5, 8, 9, 0.9].map(isOutside)).toEqual([false, false, false, true, true]);
    expect(hasLimits).toBe(true);
    expect(plan([1, 5]).hasLimits).toBe(false);
  });

  it('refuses limits in the wrong order', () => {
    expect(plan([1, 5], { yMin: 8, yMax: 2 }).problem).toMatch(/must be below/);
    expect(plan([1, 5], { yMin: 9 }).problem).toMatch(/must be below/);
    // One value alone has no spread. That is no mistake of the user.
    expect(plan([5]).problem).toBeNull();
  });
});

describe('a log scale', () => {
  it('has the same distance between 1, 10 and 100, and plain numbers', () => {
    const scale = plan([1, 100], { yScale: 'log' }).createScale([0, 100]);
    expect([1, 10, 100].map(scale).map(Math.round)).toEqual([0, 50, 100]);
    expect(scale.ticks(3).map(scale.tickFormat(3)).filter(Boolean)).toEqual(['1', '10', '100']);
  });

  it('refuses 0 and negative values instead of leaving them out', () => {
    expect(plan([0, -1, 10], { yScale: 'log' }).problem).toMatch(/"dose" has 2/);
    expect(plan([1, 10], { yScale: 'log', yMin: 0 }).problem).toMatch(/must be above 0/);
    expect(plan([1, 10], { yScale: 'log' }).problem).toBeNull();
  });
});

it('says how many values are hidden, and whether they still count', () => {
  expect(describeOutside(0, 'y')).toBe('');
  expect(describeOutside(1, 'x')).toBe('1 value lies outside the x axis');
  expect(describeOutside(3, 'y', true)).toBe('3 values lie outside the y axis, but still count in the summary');
});
