import { expect, it } from 'vitest';
import { placeNames, type Head } from '../lollipop-labels';

const head = (name: string, x: number, y: number): Head => ({ name, x, y, r: 6, bottom: 200 });
const area = { left: -40, right: 300, top: 0 };

it('a name stands above its head when there is room', () => {
  const heads = [head('p.R175H', 50, 80), head('p.R282W', 200, 100)];
  expect(placeNames(heads, heads, area).map(({ x, anchor, line }) => [x, anchor, line])).toEqual([[50, 'middle', undefined], [200, 'middle', undefined]]);
});

it('names of near mutations do not cover each other or a head', () => {
  const heads = [head('p.R248Q', 100, 60), head('p.R273H', 110, 75), head('p.R282W', 114, 120), head('p.R175H', 80, 85)];
  const names = placeNames(heads, heads, area);
  expect(names).toHaveLength(4);
  const boxes = names.map(({ x, y, anchor }) => {
    const left = { start: x, middle: x - 21, end: x - 42 }[anchor];
    return { left, right: left + 42, top: y - 10, bottom: y };
  });
  for (const [i, a] of boxes.entries()) {
    for (const b of boxes.slice(i + 1)) expect(a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom).toBe(false);
    for (const { x, y } of heads) expect(a.left < x + 6 && x - 6 < a.right && a.top < y + 6 && y - 6 < a.bottom).toBe(false);
  }
});

it('leaves out a name without a free place', () => {
  const heads = Array.from({ length: 30 }, (_, i) => head(`p.R${100 + i}H`, 100 + i, 30));
  expect(placeNames(heads, heads, area).length).toBeLessThan(30);
});
