import { describe, expect, it } from 'vitest';
import { pairedTTest, wilcoxonTest } from '../paired-tests';

/** The data set "sleep" of R: extra hours of sleep of the same 10 people with two drugs. */
const SLEEP = [[0.7, -1.6, -0.2, -1.2, -0.1, 3.4, 3.7, 0.8, 0.0, 2.0], [1.9, 0.8, 1.1, 0.1, -0.1, 4.4, 5.5, 1.6, 4.6, 3.4]];
const NO_TIES = [[12.1, 9.8, 15.2, 11.4, 13.9, 10.7, 14.3, 8.6], [10.4, 9.1, 12.9, 11.9, 11.2, 9.7, 11.3, 8.4]];
const TIES = [[5, 7, 9, 6, 8, 10, 4], [3, 5, 8, 7, 5, 9, 4]];
const ZEROS = [[1, 2, 3, 4, 5, 6], [1, 2, 1, 1, 9, 1]];
const waves = (count: number, round = (value: number) => value) => [
  Array.from({ length: count }, (_, k) => round(10 + Math.sin(k + 1) * 3 + (k + 1) / 20)),
  Array.from({ length: count }, (_, k) => round(10 + Math.cos(k + 1) * 2)),
];

/** All expected numbers come from R 4.6.2: t.test and wilcox.test with paired = TRUE. */
describe('the paired t-test', () => {
  it.each([
    ['sleep', SLEEP, -4.06212768338204, 9, 0.00283289019738],
    ['no ties', NO_TIES, 3.1523697734222, 7, 0.0160987389681],
    ['zeros', ZEROS, 0.790569415042, 5, 0.465022638261],
    ['two pairs', [[1, 4], [2, 7]], -2, 1, 0.295167235301],
  ])('%s', (_name, [a, b], t, degrees, p) => {
    const result = pairedTTest(a, b);
    if ('problem' in result) throw new Error(result.problem);
    expect(result.t).toBeCloseTo(t, 9);
    expect(result.degrees).toBe(degrees);
    expect(result.p).toBeCloseTo(p, 11);
  });

  it('says why it cannot be calculated', () => {
    expect(pairedTTest([1], [2])).toEqual({ problem: 'fewer than 2 subjects are in both groups' });
    expect(pairedTTest([1, 2, 3], [2, 3, 4])).toEqual({ problem: 'every subject has the same change' });
    // Computers do not store these numbers exactly, so the changes differ in the last digit.
    expect(pairedTTest([0.1, 0.2, 0.3], [0.2, 0.3, 0.4])).toEqual({ problem: 'every subject has the same change' });
  });
});

describe('the Wilcoxon signed-rank test', () => {
  it.each([
    ['sleep, with a zero and a tie', SLEEP, 0, 0.00390625, true],
    ['no ties', NO_TIES, 34, 0.0234375, true],
    ['ties', TIES, 24, 0.125, true],
    ['zeros', ZEROS, 13, 0.5, true],
    ['49 pairs', waves(49), 914, 0.00225283928194, true],
    ['50 pairs', waves(50), 944, 0.00313782336932, false],
    ['60 pairs', waves(60), 1445, 0.0000970029146508, false],
    ['60 pairs with ties and zeros', waves(60, Math.round), 1131.5, 0.0000529898786439, false],
  ])('%s', (_name, [a, b], v, p, isExact) => {
    const result = wilcoxonTest(a, b);
    if ('problem' in result) throw new Error(result.problem);
    expect(result).toMatchObject({ v, isExact });
    expect(result.p).toBeCloseTo(p, 10);
  });

  it('gives equal ranks to changes that only differ by the rounding of the computer', () => {
    // 0.3 - 0.2 and 0.2 - 0.1 are both 0.1 in the table.
    expect(wilcoxonTest([0.3, 0.2, 0.5], [0.2, 0.1, 0.7])).toEqual(wilcoxonTest([3, 2, 5], [2, 1, 7]));
  });

  it('says why it cannot be calculated', () => {
    expect(wilcoxonTest([1], [2])).toEqual({ problem: 'fewer than 2 subjects are in both groups' });
    expect(wilcoxonTest([3, 4], [3, 4])).toEqual({ problem: 'no subject has a change' });
  });
});
