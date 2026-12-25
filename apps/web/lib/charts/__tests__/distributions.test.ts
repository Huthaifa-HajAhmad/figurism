import { describe, expect, it } from 'vitest';
import { fTail, normalTail, studentizedRangeTail, tTail } from '../distributions';

/** Allows a relative difference, because the smallest p-values matter as much as the large ones. */
const near = (value: number, expected: number, tolerance = 1e-8) => expect(Math.abs(value / expected - 1)).toBeLessThan(tolerance);

/** The degrees of freedom of small and of large studies. With many values, the calculation has its weight in a narrow place. */
const DEGREES = [1, 2, 5, 12, 40, 45, 100, 507, 1000, 5000];

describe('tails of the distributions, compared with R 4.6.2', () => {
  it.each([[0.3, 7.35, 0.77248498436], [2.5, 3.2, 0.0824417371617], [40, 11, 2.89254089812e-13]])('2 * pt(-%d, %d)', (t, degrees, p) => near(tTail(t, degrees), p));
  it.each([[0.5, 2, 12, 0.618624851325], [4, 3, 7, 0.0596308221512], [60, 5, 30, 1.03181166068e-14]])('pf(%d, %d, %d)', (f, a, b, p) => near(fTail(f, a, b), p));
  it.each([[0.2, 0.841480581122], [1.96, 0.0499957902964], [3, 0.00269979606326], [10, 1.52397060483e-23]])('2 * pnorm(-%d)', (z, p) => near(normalTail(z), p));
  it.each([
    [3.5, 3, 12, 0.0699954852754], [1, 2, 5, 0.51108408043], [6, 4, 20, 0.00208064325552], [4.5, 10, 60, 0.0652861017259],
    [12, 3, 8, 7.43215028023e-5], [0.5, 5, 2, 0.994010168561], [3.6, 3, 200, 0.031180712769],
  ])('ptukey(%d, %d, %d)', (q, groups, degrees, p) => near(studentizedRangeTail(q, groups, degrees), p, 1e-4));

  it.each([
    [1, 3, 100, 0.759864353872], [0.5, 5, 500, 0.996647846784], [1, 3, 1000, 0.759345231127], [1, 10, 1000, 0.999473857611], [0.735391, 3, 507, 0.861611887843],
  ])('ptukey(%d, %d, %d): small differences in large groups', (q, groups, degrees, p) => near(studentizedRangeTail(q, groups, degrees), p, 1e-6));

  it('is also right where ptukey itself is not exact: the integral of the formula, calculated with integrate() in R', () => {
    near(studentizedRangeTail(9, 3, 500), 1.33464441915e-9, 1e-6);
  });

  it.each([
    [3.5, 3, 1, 0.3598752696], [300, 4, 1, 0.005475416506], [30, 5, 2, 0.00680497527], [0.3, 3, 3, 0.9756971294], [15, 6, 10, 1.004526019e-5],
    [100, 3, 12, 1.202228721e-16], [4, 8, 20, 0.1428286634], [12, 3, 40, 5.25456252e-10], [5, 4, 45, 0.005107852995],
  ])('q = %d, %d groups, %d degrees of freedom, also calculated with integrate() in R', (q, groups, degrees, p) => near(studentizedRangeTail(q, groups, degrees), p, 1e-5));
});

it.each([[20, 2], [8, 2], [3, 1], [20, 5], [4, 9], [5, 30], [1000, 1], [1e9, 1], [100, 2], [100, 12], [0.01, 1]])('agrees with the t-test when there are only two groups (q = %d, %d degrees of freedom)', (q, degrees) => {
  near(studentizedRangeTail(q, 2, degrees), tTail(q / Math.SQRT2, degrees), 1e-4);
});

it.each(DEGREES)('agrees with the t-test for every distance of two groups (%d degrees of freedom)', (degrees) => {
  for (const q of [0.01, 0.1, 0.5, 1, 2, 3.5, 5, 8, 20, 300, 1e6]) {
    const p = tTail(q / Math.SQRT2, degrees);
    if (p > 1e-20) near(studentizedRangeTail(q, 2, degrees), p, 1e-6);
  }
});

it('gives the ends of the distributions', () => {
  expect(tTail(0, 5)).toBe(1);
  expect(tTail(Infinity, 5)).toBe(0);
  expect(fTail(0, 2, 5)).toBe(1);
  expect(studentizedRangeTail(0, 3, 5)).toBe(1);
  expect(studentizedRangeTail(1000, 3, 50)).toBeLessThan(1e-50);
});

it('never turns a value that does not exist into a small p-value', () => {
  expect([tTail(NaN, 5), fTail(NaN, 2, 6), studentizedRangeTail(NaN, 3, 6)]).toEqual([NaN, NaN, NaN]);
});
