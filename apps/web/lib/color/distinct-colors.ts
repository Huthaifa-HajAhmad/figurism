import * as d3 from 'd3';

/**
 * The smallest difference between an added colour and every other one, as a distance in the Lab colour space.
 * In this space, the distance between two colours is close to how different they look.
 */
export const SMALLEST_DIFFERENCE = 20;

/** Colours that can be added: not too bright, and none that is hard to see on a white page. */
const CANDIDATES = d3
  .cross(d3.range(0, 360, 15), d3.cross([30, 50, 65], [30, 40, 50, 60, 70, 78]))
  .map(([hue, [chroma, light]]) => d3.hcl(hue, chroma, light))
  .filter((color) => color.displayable())
  .map((color) => color.formatHex());

function difference(first: string, second: string): number {
  const [a, b] = [d3.lab(first), d3.lab(second)];
  return Math.hypot(a.l - b.l, a.a - b.a, a.b - b.b);
}

/** Adds the candidate that differs most from all colours so far, until no clearly different one is left. */
function extend(palette: string[]): string[] {
  const colors = [...palette];
  const nearest = new Map(CANDIDATES.map((candidate) => [candidate, d3.min(colors, (color) => difference(color, candidate))!]));
  for (;;) {
    const [best, distance] = d3.greatest(nearest, ([, value]) => value)!;
    if (!(distance >= SMALLEST_DIFFERENCE)) return colors;
    colors.push(best);
    for (const [candidate, value] of nearest) nearest.set(candidate, Math.min(value, difference(best, candidate)));
  }
}

const extended = new Map<string, string[]>();

/** The palette, followed by more colours for figures that have more groups than the palette has colours. */
export function distinctColors(palette: string[]): string[] {
  const key = palette.join();
  if (!extended.has(key)) extended.set(key, extend(palette));
  return extended.get(key)!;
}
