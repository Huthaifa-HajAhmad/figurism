import { describe, it, expect } from 'vitest';
import { resolveChartDimensions, sizeLabel } from '../resolve-dimensions';

const toMm = (px: number) => (px * 25.4) / 96;

describe('resolveChartDimensions', () => {
  it.each([
    ['nature_genetics_2col', 183], ['nature_genetics', 89], ['nature_genetics_1_5col', 120],
    ['ajhg_2col', 174], ['ajhg', 85], ['gim_2col', 178], ['gim', 86], ['ajmg', 83], ['bmc', 85], ['bmc_2col', 170], ['plos', 132], ['plos_2col', 190],
  ])('gives %s the column width that the journal asks for: %i mm', (preset, mm) => {
    expect(Math.abs(toMm(resolveChartDimensions(preset).width) - mm)).toBeLessThan(0.2);
  });

  it('prioritizes explicit width and height when supplied', () => {
    expect(resolveChartDimensions('nature_genetics_2col', 500, 300)).toEqual({ width: 500, height: 300 });
  });

  it('uses fallbacks when preset is unknown or undefined', () => {
    expect(resolveChartDimensions(undefined, undefined, undefined, 650, 420)).toEqual({ width: 650, height: 420 });
  });
});

describe('sizeLabel', () => {
  it('describes the real size of the figure', () => {
    expect(sizeLabel('ajhg')).toBe('85 × 85 mm');
  });
});
