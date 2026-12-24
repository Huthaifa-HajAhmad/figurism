import * as d3 from 'd3';
import { describe, expect, it } from 'vitest';
import { distinctColors, SMALLEST_DIFFERENCE } from '../distinct-colors';
import { GROUP_PALETTES } from '../palettes';

const difference = (a: string, b: string) => {
  const [p, q] = [d3.lab(a), d3.lab(b)];
  return Math.hypot(p.l - q.l, p.a - q.a, p.b - q.b);
};

describe.each(GROUP_PALETTES)('the colours for groups in "$name"', ({ colors }) => {
  const all = distinctColors(colors);
  const added = all.slice(colors.length);

  it('start with the palette, so figures with few groups stay the same', () => {
    expect(all.slice(0, colors.length)).toEqual(colors);
  });

  it('are enough for 20 groups', () => {
    expect(all.length).toBeGreaterThanOrEqual(20);
  });

  it('add only colours that differ clearly from every other one', () => {
    for (const color of added) {
      const others = all.filter((other) => other !== color);
      expect(Math.min(...others.map((other) => difference(color, other)))).toBeGreaterThanOrEqual(SMALLEST_DIFFERENCE);
    }
  });

  it('add only colours that are visible on a white page', () => {
    for (const color of added) expect(d3.lab(color).l).toBeLessThan(80);
  });
});
