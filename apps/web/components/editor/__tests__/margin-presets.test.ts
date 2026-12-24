import { describe, expect, it } from 'vitest';
import { autoFitMargins } from '../margin-presets';

describe('autoFitMargins', () => {
  it('leaves more room at the right side of a forest plot, where the estimates stand', () => {
    const forest = autoFitMargins('forest-plot');
    expect(forest.marginRight).toBeGreaterThan(autoFitMargins('scatter-plot').marginRight!);
    // The study names decide the left side, so there is nothing to set.
    expect(forest.marginLeft).toBeUndefined();
  });

  it('gives both names of the heatmap the same margins', () => {
    expect(autoFitMargins('clustered-heatmap')).toEqual(autoFitMargins('heatmap'));
  });
});
