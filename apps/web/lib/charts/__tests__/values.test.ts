import { describe, expect, it } from 'vitest';
import { holdsLogarithms, isPValueColumn, pickColumn } from '../values';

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

describe('pickColumn', () => {
  const data = [{ time: 1, group: 'a' }];

  it('uses a usual name when nothing was chosen', () => {
    expect(pickColumn(data, undefined, ['group'])).toBe('group');
  });

  it('respects the choice of no column', () => {
    expect(pickColumn(data, '', ['group'])).toBeUndefined();
  });
});
