import { describe, expect, it } from 'vitest';
import { findFreePlace, isCovering, moveBox } from '../name-room';

const paper = { left: 0, right: 400, top: 0, bottom: 300 };
const name = { left: 100, right: 140, top: 100, bottom: 110 };

describe('the room of a name', () => {
  it('is taken by a dot that touches it, and not by a dot near its corner', () => {
    expect(isCovering(name, { dots: [{ x: 143, y: 105, r: 4 }], texts: [] })).toBe(true);
    expect(isCovering(name, { dots: [{ x: 143, y: 113, r: 4 }], texts: [] })).toBe(false);
    expect(isCovering(name, { dots: [], texts: [{ left: 130, right: 200, top: 105, bottom: 120 }] })).toBe(true);
  });

  it('is found at the shortest distance where nothing is covered', () => {
    const surroundings = { dots: [{ x: 120, y: 105, r: 4 }], texts: [], paper };
    const step = findFreePlace(name, surroundings, 1)!;
    expect(isCovering(moveBox(name, step), surroundings)).toBe(false);
    expect(Math.hypot(...step)).toBe(12);
  });

  it('counts the movement in units of the drawing, also when the figure is enlarged', () => {
    const [x, y] = findFreePlace(name, { dots: [{ x: 120, y: 105, r: 4 }], texts: [], paper }, 2)!;
    expect(Math.hypot(x, y)).toBe(8);
  });

  it('is found around a dot that only the longest movements can reach', () => {
    // The left part of the page is full, and one dot covers the first free place.
    const wall = { left: 0, right: 150, top: 0, bottom: 300 };
    expect(findFreePlace(name, { dots: [], texts: [wall], paper }, 1)).toEqual([52, 0]);
    const surroundings = { dots: [{ x: 172, y: 105, r: 20 }], texts: [wall], paper };
    const step = findFreePlace(name, surroundings, 1)!;
    expect(isCovering(moveBox(name, step), surroundings)).toBe(false);
  });

  it('is not outside of the page, and there may be none', () => {
    const everywhere = { left: 0, right: 400, top: 0, bottom: 300 };
    expect(findFreePlace(name, { dots: [], texts: [everywhere], paper }, 1)).toBeNull();
  });
});
