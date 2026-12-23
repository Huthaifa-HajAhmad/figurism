import { describe, it, expect } from 'vitest';
import { resolveChartDimensions, JOURNAL_DIMENSION_PRESETS } from '../resolve-dimensions';

describe('resolveChartDimensions', () => {
  it('resolves journal presets accurately', () => {
    const nat = resolveChartDimensions('nature_genetics_2col');
    expect(nat.width).toBe(720);
    expect(nat.height).toBe(480);

    const ajhg1 = resolveChartDimensions('ajhg');
    expect(ajhg1.width).toBe(330);
    expect(ajhg1.height).toBe(330);

    const nat15 = resolveChartDimensions('nature_genetics_1_5col');
    expect(nat15.width).toBe(500);
    expect(nat15.height).toBe(400);

    const cell15 = resolveChartDimensions('cell_genomics_1_5col');
    expect(cell15.width).toBe(460);
    expect(cell15.height).toBe(380);

    const trackWide = resolveChartDimensions('nature_genetics_track_wide');
    expect(trackWide.width).toBe(720);
    expect(trackWide.height).toBe(240);
  });

  it('prioritizes explicit width and height when supplied', () => {
    const custom = resolveChartDimensions('nature_genetics_2col', 500, 300);
    expect(custom.width).toBe(500);
    expect(custom.height).toBe(300);
  });

  it('uses fallbacks when preset is unknown or undefined', () => {
    const fallback = resolveChartDimensions(undefined, undefined, undefined, 650, 420);
    expect(fallback.width).toBe(650);
    expect(fallback.height).toBe(420);
  });
});
