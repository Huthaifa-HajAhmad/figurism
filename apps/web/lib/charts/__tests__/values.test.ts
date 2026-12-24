import { describe, expect, it } from 'vitest';
import { holdsLogarithms, pickColumn } from '../values';

describe('holdsLogarithms', () => {
  it.each(['neg_log10_p', '-log10(p)', 'neglog10p', 'nlog10p', 'log_p', 'logP', 'negLogP', 'mlogp', 'minus_log_pvalue', 'LOG10P', 'log10_padj', '-log10(FDR)'])(
    'recognises "%s"', (name) => expect(holdsLogarithms(name)).toBe(true));

  // These p-values are not logarithms, although their names contain the three letters.
  it.each(['logrank_p', 'p_logreg', 'pathology_p', 'logistic_p', 'P.logit', 'analog_p', 'catalog_pvalue', 'pvalue'])(
    'is not confused by "%s"', (name) => expect(holdsLogarithms(name)).toBe(false));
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
