import { describe, expect, it } from 'vitest';
import { findTopRows } from '../top-rows';

describe('findTopRows', () => {
  it('takes the smallest p-values', () => {
    const rows = [{ p: 0.5 }, { p: 1e-9 }, { p: 'NA' }, { p: 0.01 }];
    expect(findTopRows(rows, 'p', 2)).toEqual([{ p: 1e-9 }, { p: 0.01 }]);
  });

  it('knows that "<0.001" is a small p-value', () => {
    const rows = [{ p: 0.5 }, { p: '<0.001' }, { p: 0.01 }];
    expect(findTopRows(rows, 'p', 2)).toEqual([{ p: '<0.001' }, { p: 0.01 }]);
  });

  it('leaves out a limit that says nothing about the rank', () => {
    const pValues = [{ p: '>0.001' }, { p: 0.01 }, { p: 0.05 }];
    expect(findTopRows(pValues, 'p', 2)).toEqual([{ p: 0.01 }, { p: 0.05 }]);
    const counts = [{ count: '<100' }, { count: 50 }, { count: '>60' }];
    expect(findTopRows(counts, 'count', 2)).toEqual([{ count: '>60' }, { count: 50 }]);
  });

  it('takes the largest values of every other column', () => {
    const rows = [{ count: 5 }, { count: 62 }, { count: null }, { count: 48 }];
    expect(findTopRows(rows, 'count', 2)).toEqual([{ count: 62 }, { count: 48 }]);
  });

  it('takes the largest values when p-values are already -log10', () => {
    expect(findTopRows([{ neg_log10_p: 0.2 }, { neg_log10_p: 0.9 }], 'neg_log10_p', 1)).toEqual([{ neg_log10_p: 0.9 }]);
  });
});
