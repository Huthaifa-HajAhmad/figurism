import { describe, expect, it } from 'vitest';
import { adjustPValues, mannWhitneyTest, oneWayAnova, tukeyTest, welchTest } from '../group-tests';

const A = [5.1, 4.9, 6.2, 5.8, 6.0];
const B = [7.1, 6.8, 7.9, 8.4, 6.5, 7.7];
const C = [5.5, 6.1, 5.9, 6.6];

/** All expected numbers come from R 4.6.2: t.test, wilcox.test, aov, TukeyHSD and p.adjust. */
describe("Welch's t-test", () => {
  it.each([
    ['A and B', A, B, -4.62197331911786, 8.99082568807339, 0.00125420856527],
    ['A and C', A, C, -1.240953051498, 6.991500562463, 0.254642498324],
    ['B and C', B, C, 3.68859013058164, 7.99994125918724, 0.00614273956669],
  ])('%s', (_name, a, b, t, degrees, p) => {
    const result = welchTest(a, b);
    if ('problem' in result) throw new Error(result.problem);
    expect(result.t).toBeCloseTo(t, 9);
    expect(result.degrees).toBeCloseTo(degrees, 9);
    expect(result.p).toBeCloseTo(p, 11);
  });

  it('stays exact for a very small p-value', () => {
    expect((welchTest([1000.1, 1000.2, 1000.3], [1, 2, 3]) as { p: number }).p / 2.57521943493e-7).toBeCloseTo(1, 6);
  });

  it('says why it cannot be calculated', () => {
    expect(welchTest([1], [2, 3])).toEqual({ problem: 'a group has fewer than 2 values' });
    expect(welchTest([2, 2, 2], [3, 3])).toEqual({ problem: 'the values in both groups do not vary' });
    // Computers store 0.1 + 0.2 not exactly, so equal values can have a tiny spread.
    expect(welchTest([0.1 + 0.2, 0.3], [0.7, 0.7])).toEqual({ problem: 'the values in both groups do not vary' });
  });
});

describe('the Mann-Whitney U test', () => {
  it.each([
    ['A and B', A, B, 0, 0.004329004329], ['A and C', A, C, 6, 0.412698412698], ['B and C', B, C, 23, 0.0190476190476],
    ['equal values', [1, 2, 2, 3, 4], [2, 3, 5, 6, 6, 7], 4.5, 0.0649350649351],
  ])('is exact for small groups: %s', (_name, a, b, u, p) => {
    const result = mannWhitneyTest(a, b);
    expect(result).toMatchObject({ u, isExact: true });
    expect((result as { p: number }).p).toBeCloseTo(p, 11);
  });

  const cycle = (count: number, length: number, start: number) => Array.from({ length: count }, (_, i) => ((i + 1) % length) + start);

  it('is exact up to 49 values in each group, as in R', () => {
    const result = mannWhitneyTest(cycle(49, 17, 0.5), cycle(49, 13, 3));
    expect(result).toMatchObject({ u: 1142, isExact: true });
    expect((result as { p: number }).p).toBeCloseTo(0.680115722843, 9);
  });

  it('uses the normal approximation for larger groups', () => {
    const result = mannWhitneyTest(cycle(60, 17, 0.5), cycle(55, 13, 4));
    expect(result).toMatchObject({ u: 1287, isExact: false });
    expect((result as { p: number }).p).toBeCloseTo(0.0422813389248, 10);
  });

  it('says why it cannot be calculated', () => {
    expect(mannWhitneyTest([1], [2, 3])).toEqual({ problem: 'a group has fewer than 2 values' });
    expect(mannWhitneyTest([2, 2], [2, 2])).toEqual({ problem: 'all values are equal' });
  });
});

describe('one-way ANOVA', () => {
  const anova = oneWayAnova([A, B, C]);
  if ('problem' in anova) throw new Error(anova.problem);

  it('compares all groups', () => {
    expect(anova.degrees).toEqual([2, 12]);
    expect(anova.f).toBeCloseTo(12.91551628934291, 9);
    expect(anova.p).toBeCloseTo(0.00101858741141, 11);
  });

  it("compares two groups with Tukey's test", () => {
    expect(tukeyTest(A, B, anova)).toBeCloseTo(0.00109005290725, 7);
    expect(tukeyTest(A, C, anova)).toBeCloseTo(0.57214823776823, 7);
    expect(tukeyTest(C, B, anova)).toBeCloseTo(0.01196669595109, 7);
  });

  it('is right for small differences between large groups', () => {
    const large = (shift: number) => Array.from({ length: 170 }, (_, i) => ((i + 1) % 5) - 2 + shift);
    const groups = [0, 0.08, 0.5].map(large);
    const result = oneWayAnova(groups);
    if ('problem' in result) throw new Error(result.problem);
    expect(tukeyTest(groups[0], groups[1], result)).toBeCloseTo(0.861611869558, 6);
    expect(tukeyTest(groups[1], groups[2], result)).toBeCloseTo(0.017969055686, 6);
  });

  it('says why it cannot be calculated', () => {
    expect(oneWayAnova([A])).toEqual({ problem: 'there is only one group' });
    expect(oneWayAnova([[1], [2], [3]])).toEqual({ problem: 'every group has only one value' });
    expect(oneWayAnova([[1, 1], [2, 2]])).toEqual({ problem: 'the values inside the groups do not vary' });
  });
});

it('corrects p-values for many tests, as p.adjust in R', () => {
  const p = [0.01, 0.04, 0.03, 0.005];
  const rounded = (values: number[]) => values.map((value) => Number(value.toFixed(10)));
  expect(rounded(adjustPValues(p, 'holm'))).toEqual([0.03, 0.06, 0.06, 0.02]);
  expect(rounded(adjustPValues(p, 'bh'))).toEqual([0.02, 0.04, 0.04, 0.02]);
  expect(rounded(adjustPValues([0.01, 0.4, 0.03, 0.005], 'bonferroni'))).toEqual([0.04, 1, 0.12, 0.02]);
  expect(adjustPValues(p, 'none')).toEqual(p);
});

describe('very large and very small values', () => {
  const scaled = (factor: number) => [[1, 2, 3], [4, 5, 6], [7, 8, 9]].map((values) => values.map((value) => value * factor));

  it.each([1, 1e80, 1e-85])('give the same result in another unit (factor %d)', (factor) => {
    const [a, b, c] = scaled(factor);
    const welch = welchTest(a, b);
    if ('problem' in welch) throw new Error(welch.problem);
    // R: t.test(1:3, 4:6)
    expect(welch.degrees).toBeCloseTo(4, 9);
    expect(welch.p).toBeCloseTo(0.0213116, 6);
    expect((oneWayAnova([a, b, c]) as { p: number }).p).toBeCloseTo(0.001, 9);
  });

  it('are refused when the computer cannot hold their squares', () => {
    const [a, b, c] = scaled(1e160);
    expect(welchTest(a, b)).toEqual({ problem: 'the values are too large' });
    expect(oneWayAnova([a, b, c])).toEqual({ problem: 'the values are too large' });
  });
});

it('leaves empty groups out of an ANOVA', () => {
  const [a, b] = [[1, 2, 3], [4, 5, 6]];
  const anova = oneWayAnova([a, [], b]);
  if ('problem' in anova) throw new Error(anova.problem);
  // R: summary(aov(...)) and TukeyHSD(aov(...)). With two groups, both give the same p-value.
  expect(anova).toMatchObject({ degrees: [1, 4], groupCount: 2 });
  expect(anova.f).toBeCloseTo(13.5, 10);
  expect(anova.p).toBeCloseTo(0.0213117, 5);
  expect(tukeyTest(a, b, anova)).toBeCloseTo(0.0213117, 4);
  expect(oneWayAnova([a, []])).toEqual({ problem: 'there is only one group' });
});
