import { describe, expect, it } from 'vitest';
import { parseOutcomes, rocCurve, scoreCurve } from '../roc';

describe('rocCurve', () => {
  it('sorts steps with the same false positive rate and adds the end points', () => {
    const { points, auc } = rocCurve([{ fpr: 0.5, tpr: 1 }, { fpr: 0, tpr: 0.8 }, { fpr: 0, tpr: 0.4 }]);
    expect(points).toEqual([
      { fpr: 0, tpr: 0 }, { fpr: 0, tpr: 0.4 }, { fpr: 0, tpr: 0.8 }, { fpr: 0.5, tpr: 1 }, { fpr: 1, tpr: 1 },
    ]);
    expect(auc).toBeCloseTo(0.95);
  });
});

describe('scoreCurve', () => {
  const scores = [0.1, 0.35, 0.4, 0.8, 0.55, 0.4, 0.9, 0.7, 0.35, 0.2, 0.65, 0.4];
  const results = [0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1];
  const cases = scores.map((score, i) => ({ score, event: results[i] === 1 }));

  // The expected numbers come from roc() and ci.auc() of the R package pROC 1.19.1. The scores contain ties.
  it('calculates the same area and DeLong interval as pROC', () => {
    const { auc, interval } = scoreCurve(cases)!;
    expect(auc).toBeCloseTo(0.8888888889, 9);
    expect(interval![0]).toBeCloseTo(0.6987261142, 9);
    expect(interval![1]).toBe(1);
  });

  it('can count lower scores as the event, like direction ">" in pROC', () => {
    const { auc, interval } = scoreCurve(cases, true)!;
    expect(auc).toBeCloseTo(0.1111111111, 9);
    expect(interval![0]).toBe(0);
    expect(interval![1]).toBeCloseTo(0.3012738858, 9);
  });

  it('gives one point for each different score', () => {
    const { points } = scoreCurve(cases)!;
    const rounded = points.map(({ fpr, tpr }) => [Number(fpr.toFixed(3)), Number(tpr.toFixed(3))]);
    expect(rounded).toEqual([
      [0, 0], [0, 0.167], [0, 0.333], [0, 0.5], [0.167, 0.5], [0.167, 0.667], [0.333, 1], [0.667, 1], [0.833, 1], [1, 1],
    ]);
  });

  it('gives no curve when all patients have the same result', () => {
    expect(scoreCurve([{ score: 1, event: true }, { score: 2, event: true }])).toBeNull();
  });

  it('gives no interval for a single patient with the event, or when the groups do not overlap', () => {
    const controls = [{ score: 1, event: false }, { score: 3, event: false }];
    expect(scoreCurve([...controls, { score: 2, event: true }])).toMatchObject({ auc: 0.5, interval: null });
    expect(scoreCurve([...controls, { score: 4, event: true }, { score: 5, event: true }])).toMatchObject({ auc: 1, interval: null });
  });
});

describe('parseOutcomes', () => {
  it.each([
    [[1, 0, null], [true, false, null]],
    [['Case', 'Control', 'unknown'], [true, false, null]],
    [['positive', 'negative', ''], [true, false, null]],
    [['malignant', 'benign', 'yes'], [true, false, true]],
    // 1 and 2 are the codes of R and PLINK: 2 has the event.
    [[1, 2], [false, true]],
    [[0, 1, 2], [null, null, null]],
  ])('reads %j', (values, expected) => {
    expect(parseOutcomes(values)).toEqual(expected);
  });
});
