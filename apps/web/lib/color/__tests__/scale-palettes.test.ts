import * as d3 from 'd3';
import { describe, expect, it } from 'vitest';
import { scalePalette, scalePalettes } from '../scale-palettes';

const lightness = (colors: string[]) => colors.map((color) => d3.lab(color).l);

describe('palettes for a colour scale', () => {
  it('go in one direction when there is no middle point', () => {
    for (const { colors } of scalePalettes({})) {
      const steps = d3.pairs(lightness(colors), (a, b) => Math.sign(b - a));
      expect(new Set(steps).size).toBe(1);
    }
  });

  it('are lightest near the middle when there is one', () => {
    for (const { colors } of scalePalettes({ colorMidpoint: 0 })) {
      const values = lightness(colors);
      expect(values.indexOf(Math.max(...values))).toBeGreaterThan(0);
      expect(values.indexOf(Math.max(...values))).toBeLessThan(values.length - 1);
    }
  });

  it('are the choice of the user, or the first one when the choice does not fit', () => {
    expect(scalePalette({ paletteId: 'viridis' }).id).toBe('viridis');
    expect(scalePalette({ paletteId: 'viridis', colorMidpoint: 0 })).toBe(scalePalettes({ colorMidpoint: 0 })[0]);
    // These colours stand for separate groups and have no order.
    expect(scalePalette({ paletteId: 'okabe_ito' })).toBe(scalePalettes({})[0]);
  });
});
