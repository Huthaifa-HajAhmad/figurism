import * as d3 from 'd3';
import { expect, it } from 'vitest';
import { COLOR_PALETTES, GROUP_PALETTES } from '../palettes';

it('palettes for groups have no nearly white middle, because such a bar or line could not be seen', () => {
  const isNearlyWhite = (color: string) => d3.lab(color).l > 96;
  for (const { colors } of GROUP_PALETTES) expect(colors.slice(1).some(isNearlyWhite)).toBe(false);
  expect(COLOR_PALETTES.length).toBeGreaterThan(GROUP_PALETTES.length);
});
