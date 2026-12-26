import { describe, expect, it } from 'vitest';
import { holdsLogarithms, isPValueColumn, negativeLog10, pickColumn } from '../values';

describe('holdsLogarithms', () => {
  it.each(['neg_log10_p', '-log10(p)', 'neglog10p', 'nlog10p', 'log_p', 'logP', 'negLogP', 'mlogp', 'minus_log_pvalue', 'LOG10P', 'log10_padj', '-log10(FDR)', 'logFDR', '-logFDR', 'logQvalue', '-log10(logrank_p)'])(
    'recognises "%s"', (name) => expect(holdsLogarithms(name)).toBe(true));

  // These p-values are not logarithms, although their names contain the three letters.
  it.each(['logrank_p', 'log_rank_p', 'Log-rank p', 'LogRankP', 'p_logreg', 'pathology_p', 'logistic_p', 'P.logit', 'analog_p', 'catalog_pvalue', 'pvalue'])(
    'is not confused by "%s"', (name) => expect(holdsLogarithms(name)).toBe(false));
});

it.each(['BH', 'holm', 'Bonferroni', 'q', 'padj', 'p_corrected', 'pvalue'])('recognises the p-values in "%s"', (name) => {
  expect(isPValueColumn(name, [0.01, null, 1])).toBe(true);
  expect(isPValueColumn(name, [2, 12])).toBe(false);
});

it.each(['p', 'P.Value', 'adj.P.Val', 'p_val_adj', 'Pr(>F)', 'Pr(>|t|)', 'Pr..Chisq.', 'P>|t|', 'pval_nominal', 'p-values', 'pvalue_cc', 'GWASpval', 'logrank_p'])('recognises the usual name "%s"', (name) => {
  expect(isPValueColumn(name, [0.01])).toBe(true);
});

it.each(['proportion', 'probability', 'power', 'percent', 'purity', 'position', 'group_value', 'quality', 'quantile', 'PR', 'PR_AUC', 'pr_rate', 'fdr_cutoff', 'p_threshold', 'padj_filter', 'p_hat', 'p_change', 'qval_score'])('does not take "%s" for a p-value', (name) => {
  expect(isPValueColumn(name, [0.01, 1])).toBe(false);
});

it('needs at least one value, and none below 0', () => {
  expect(isPValueColumn('p', [null])).toBe(false);
  expect(isPValueColumn('p', [0.1, -0.1])).toBe(false);
});

describe('negativeLog10', () => {
  it('keeps the order of the smallest p-values that a computer can store', () => {
    expect(negativeLog10(1e-315)).toBeCloseTo(315, 3);
    expect(negativeLog10(0)).toBeGreaterThan(negativeLog10(1e-315));
    expect(Number.isFinite(negativeLog10(0))).toBe(true);
  });
});

describe('pickColumn', () => {
  const data = [{ time: 1, group: 'a' }];

  it('uses a usual name when nothing was chosen', () => {
    expect(pickColumn(data, undefined, ['group'])).toBe('group');
  });

  it('respects the choice of no column', () => {
    expect(pickColumn(data, '', ['group'])).toBeUndefined();
  });
});

it.each(['p_pred', 'p_est', 'p_rate', 'p_auc'])('does not take the share "%s" for a p-value', (name) => expect(isPValueColumn(name, [0.1, 0.5])).toBe(false));
