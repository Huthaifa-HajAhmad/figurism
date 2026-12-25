import { describe, expect, it } from 'vitest';
import {
  boxSummary, chiSquareTail, countAtRisk, densityCurve, kaplanMeier, logRankTest, medianSurvival, parseEvents, type SurvivalRecord,
} from '../statistics';

const patients = (events: number[], censored: number[]): SurvivalRecord[] => [
  ...events.map((time) => ({ time, event: true })),
  ...censored.map((time) => ({ time, event: false })),
];

// The leukaemia study of Freireich (1963), a common example in textbooks: time until the disease came back, in weeks.
const drug6mp = patients([6, 6, 6, 7, 10, 13, 16, 22, 23], [6, 9, 10, 11, 17, 19, 20, 25, 32, 32, 34, 35]);
const placebo = patients([1, 1, 2, 2, 3, 4, 4, 5, 5, 8, 8, 8, 8, 11, 11, 12, 12, 15, 17, 22, 23], []);

describe('kaplanMeier', () => {
  it('matches the published 6-MP leukaemia example (Freireich 1963), which has many censored patients', () => {
    const { steps } = kaplanMeier(drug6mp);
    const survival = steps.slice(1).map(({ time, survival }) => [time, Number(survival.toFixed(3))]);
    expect(survival).toEqual([
      [6, 0.857], [7, 0.807], [10, 0.753], [13, 0.69], [16, 0.627], [22, 0.538], [23, 0.448], [35, 0.448],
    ]);
  });

  it('marks censored patients at the height of the curve', () => {
    const { censored } = kaplanMeier([{ time: 1, event: true }, { time: 2, event: false }]);
    expect(censored).toEqual([{ time: 2, survival: 0.5 }]);
  });
});

// The data set "aml" of the R package survival (version 3.8.12): time until a leukaemia came back, in weeks.
const maintained = patients([9, 13, 18, 23, 31, 34, 48], [13, 28, 45, 161]);
const notMaintained = patients([5, 5, 8, 8, 12, 23, 27, 30, 33, 43, 45], [16]);

describe('the certainty of a survival curve', () => {
  it('has the same 95% limits as survfit in R', () => {
    const limits = kaplanMeier(maintained).steps.slice(1, -1).map(({ time, lower, upper }) => [time, Number(lower!.toFixed(4)), Number(upper!.toFixed(4))]);
    expect(limits).toEqual([
      [9, 0.7541, 1], [13, 0.6192, 1], [18, 0.4884, 1], [23, 0.3769, 0.9992], [31, 0.2549, 0.9456], [34, 0.1549, 0.8753], [48, 0.0359, 0.9435],
    ]);
  });

  it('has no limits after the last patient had the event, as in R', () => {
    expect(kaplanMeier(notMaintained).steps.at(-1)).toEqual({ time: 45, survival: 0, lower: null, upper: null });
  });

  it('has the same median and 95% limits as R, and null when half of the patients were never reached', () => {
    const median = (records: SurvivalRecord[]) => medianSurvival(kaplanMeier(records).steps);
    expect(median(maintained)).toEqual({ median: 31, lower: 18, upper: null });
    expect(median(notMaintained)).toEqual({ median: 23, lower: 8, upper: null });
    // The curve stays at exactly 50% from 4 to 5. R takes the middle.
    expect(median(patients([1, 2, 3, 4, 5, 7], [6, 8]))).toEqual({ median: 4.5, lower: 3, upper: null });
    expect(median(patients([1], [2, 3, 4]))).toEqual({ median: null, lower: 1, upper: null });
  });
});

describe('countAtRisk', () => {
  it('counts the patients who are still in the study just before each time', () => {
    expect(countAtRisk(drug6mp, [0, 6, 7, 10, 22, 23, 35, 36])).toEqual([21, 21, 17, 15, 7, 6, 1, 0]);
  });
});

describe('chiSquareTail', () => {
  // The first four are the 5% limits of the printed table. The last two were calculated with SciPy.
  it.each([
    [3.841459, 1, 0.05], [5.991465, 2, 0.05], [7.814728, 3, 0.05], [11.0705, 5, 0.05],
    [16.79, 1, 4.17528e-5], [60, 1, 9.48574e-15],
  ])('is the chance of a value above %d with %i degrees of freedom', (value, degrees, expected) => {
    expect(chiSquareTail(value, degrees) / expected).toBeCloseTo(1, 4);
  });
});

it('chiSquareTail is 1 when rounding gives a tiny value below 0', () => {
  expect(chiSquareTail(-1e-16, 1)).toBe(1);
});

it.each([[1e-6, 1, 0.999202115572], [1e-6, 3, 0.999999999734], [0, 3, 1]])('chiSquareTail(%d, %d) is exact for tiny values, as in R', (value, degrees, expected) => {
  expect(chiSquareTail(value, degrees)).toBeCloseTo(expected, 9);
  expect(chiSquareTail(value, degrees)).toBeLessThanOrEqual(1);
});

describe('logRankTest', () => {
  it('matches the published result for the leukaemia study', () => {
    // Textbooks and the R function survdiff give 16.79. SciPy and statsmodels give the same p-value.
    const result = logRankTest([drug6mp, placebo])!;
    expect(result.chiSquare).toBeCloseTo(16.79294, 5);
    expect(result.degrees).toBe(1);
    expect(result.p).toBeCloseTo(4.16881e-5, 9);
  });

  it('compares three groups with one test, as statsmodels does', () => {
    const third = patients([3, 5, 9, 12, 18], [4, 14, 21]);
    const result = logRankTest([drug6mp, placebo, third])!;
    expect(result.chiSquare).toBeCloseTo(17.444533, 5);
    expect(result.degrees).toBe(2);
    expect(result.p).toBeCloseTo(1.629175e-4, 9);
  });

  it('gives no result when there is nothing to compare', () => {
    expect(logRankTest([drug6mp])).toBeNull();
    expect(logRankTest([patients([], [1, 2]), patients([], [3])])).toBeNull();
    // At the only event time, one group has already left the study.
    expect(logRankTest([patients([], [1]), patients([5], [6])])).toBeNull();
  });
});

describe('parseEvents', () => {
  it.each([
    [[1, 0, '1', '0'], [true, false, true, false]],
    [[true, false], [true, false]],
    [['Died', 'alive', 'censored', 'Dead'], [true, false, false, true]],
    [['1:DECEASED', '0:LIVING'], [true, false]],
    [['1: Alive', '0: Dead'], [false, true]],
    // The word is clear, and the number can have another coding.
    [['1:ALIVE', '2:DECEASED'], [false, true]],
    [['1:LIVING', '0:DECEASED'], [false, true]],
    [['1:Recurred', '0:DiseaseFree', '2:Unknown'], [true, false, null]],
    [['yes', 'no', '', null, 'unclear'], [true, false, null, null, null]],
  ])('reads %j', (values, expected) => {
    expect(parseEvents(values)).toEqual(expected);
  });

  it('understands the coding 1 = censored, 2 = died of the R package "survival"', () => {
    expect(parseEvents([1, 2, 2, 1])).toEqual([false, true, true, false]);
  });

  it('does not guess when a column has more than two codes, such as a tumour grade', () => {
    expect(parseEvents([0, 1, 2])).toEqual([null, null, null]);
    expect(parseEvents([1, 2, 3])).toEqual([null, null, null]);
    expect(parseEvents([1, 2, 4])).toEqual([null, null, null]);
    expect(parseEvents([-1, 1, 2])).toEqual([null, null, null]);
    expect(parseEvents([1, 2, 2.5])).toEqual([null, null, null]);
    // Words beside the 2: it is not the coding of "survival".
    expect(parseEvents(['yes', 'no', '2'])).toEqual([null, null, null]);
    expect(parseEvents([1, 2, 'NA'])).toEqual([false, true, null]);
    // 9 often stands for a missing answer.
    expect(parseEvents([1, 2, 9])).toEqual([false, true, null]);
  });
});

describe('boxSummary', () => {
  it('ends the whiskers at real data points and reports what lies beyond', () => {
    // Quartiles (R type 7): 3.25 and 7.75, so the upper limit is 14.5. The largest value below it is 9.
    expect(boxSummary([1, 2, 3, 4, 5, 6, 7, 8, 9, 100])).toEqual({
      q1: 3.25, median: 5.5, q3: 7.75, low: 1, high: 9, outliers: [100],
    });
  });
});

describe('densityCurve', () => {
  it.each([[[0.1, 0.12, 0.13, 0.5, 0.52, 0.9]], [[1000, 1100, 1500, 2000]]])('has an area of about 1 for %j', (values) => {
    const curve = densityCurve(values, 5);
    const area = curve.slice(1).reduce(
      (sum, point, i) => sum + ((point.density + curve[i].density) / 2) * (point.value - curve[i].value), 0
    );
    expect(area).toBeCloseTo(1, 2);
  });

  it('shows two peaks for two clearly separate groups between 0 and 1', () => {
    const values = [0.1, 0.11, 0.12, 0.1, 0.13, 0.9, 0.91, 0.92, 0.9, 0.89];
    const at = (value: number) =>
      densityCurve(values).reduce((a, b) => (Math.abs(b.value - value) < Math.abs(a.value - value) ? b : a)).density;
    expect(at(0.5)).toBeLessThan(at(0.11) / 2);
  });

  it('returns nothing when there is no spread', () => {
    expect(densityCurve([3, 3, 3])).toEqual([]);
  });
});

it('boxSummary measures distances between logarithms for a log scale', () => {
  const values = [0.0001, 10, 100, 1000, 10000];
  // On a log axis, 10000 is half a box above the box, and 0.0001 is 2.5 boxes below it.
  expect(boxSummary(values, true)).toMatchObject({ low: 10, high: 10000, outliers: [0.0001] });
  expect(boxSummary(values, true).median).toBeCloseTo(100);
  expect(boxSummary(values)).toMatchObject({ low: 0.0001, high: 1000, outliers: [10000] });
});
