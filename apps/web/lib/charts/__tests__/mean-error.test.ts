import { describe, expect, it } from 'vitest';
import { meanWithError, tCriticalValue } from '../statistics';

describe('tCriticalValue', () => {
  // Printed t table, two-sided 95%.
  it.each([[1, 12.7062], [2, 4.3027], [4, 2.7764], [7, 2.3646], [10, 2.2281], [30, 2.0423], [100, 1.984], [100000, 1.96]])(
    'matches the t table for %i degrees of freedom', (degrees, expected) => {
      expect(tCriticalValue(degrees)).toBeCloseTo(expected, 3);
    }
  );
});

describe('meanWithError', () => {
  // Mean 5, squared distances add up to 32, so SD = sqrt(32 / 7) and SEM = SD / sqrt(8).
  const values = [2, 4, 4, 4, 5, 5, 7, 9];

  it.each([['sd', 2.13809], ['sem', 0.755929], ['ci95', 1.787488]] as const)('calculates the %s', (kind, expected) => {
    const result = meanWithError(values, kind);
    expect(result.mean).toBe(5);
    expect(result.n).toBe(8);
    expect(result.error).toBeCloseTo(expected, 4);
  });

  it('has no error for a single value, because one value says nothing about the spread', () => {
    expect(meanWithError([3], 'sd')).toEqual({ mean: 3, n: 1, error: null });
  });
});
