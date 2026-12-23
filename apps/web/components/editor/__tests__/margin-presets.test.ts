import { describe, expect, it } from 'vitest';
import { autoFitMargins } from '../margin-presets';

describe('autoFitMargins', () => {
  it('leaves more room at both sides of a forest plot, where the study names and estimates stand', () => {
    const standard = autoFitMargins('scatter-plot');
    const forest = autoFitMargins('forest-plot');
    expect(forest.marginLeft).toBeGreaterThan(standard.marginLeft!);
    expect(forest.marginRight).toBeGreaterThan(standard.marginRight!);
  });

  it('gives both names of the heatmap the same margins', () => {
    expect(autoFitMargins('clustered-heatmap')).toEqual(autoFitMargins('heatmap'));
  });

  it('resets the symbol size only for a family tree', () => {
    expect(autoFitMargins('pedigree-tree').symbolSize).toBe(32);
    expect(autoFitMargins('bar-chart')).not.toHaveProperty('symbolSize');
  });
});
