import { ascending } from 'd3';
import { toWords } from '../templates/column-words';

export type Row = Record<string, unknown>;

/**
 * Reads a cell as a number. Empty cells and text such as "NA" give null.
 * Number('') would give 0, and the chart would then show a measurement that nobody made.
 */
export function readNumber(value: unknown): number | null {
  if (value === null || value === undefined || typeof value === 'boolean') return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

/** Reads a cell as a group name. Empty cells give null. */
export function readLabel(value: unknown): string | null {
  const text = value === null || value === undefined ? '' : String(value).trim();
  return text === '' ? null : text;
}

/**
 * The column for one role of a chart: the user's choice, or the first usual name that the data has.
 * An empty text is also a choice: no column for this role.
 */
export function pickColumn(data: Row[], chosen: string | undefined, usualNames: string[]): string | undefined {
  if (chosen === '') return undefined;
  if (chosen && chosen in data[0]) return chosen;
  return usualNames.find((name) => name in data[0]);
}

/** "log" must be a word of its own, or stand next to 10, "neg" or a p-value. It is also a part of "pathology". */
const LOGARITHM_NAMES = [
  /log[\W_]*10/i,
  /(?:neg|minus)[\W_]*log/i,
  /(?:^|[^a-z])[mn]?log(?:[^a-z]|$|fdr|[pq](?:[^a-z]|$|_?val|adj))/i,
];

/** True for a column that already holds logarithms, such as "neg_log10_p". "logrank_p" does not. */
export function holdsLogarithms(name: string): boolean {
  const withoutTest = name.replace(/log[\W_]*rank/i, '');
  return LOGARITHM_NAMES.some((pattern) => pattern.test(withoutTest));
}

/** A "q_score" is the quality of a read, a "p_cutoff" is a limit that somebody chose, and "p_hat" is an estimated share. */
const NOT_A_RESULT = /^(score|quality|phred|cutoff|threshold|filter|hat|change)$/;

/** Here "p" is a share that a model estimated, and not the result of a test. */
const IS_SHARE = /^p (pred(icted)?|est(imated?)?|rate|auc)\b/;

/** Names of p-values that are corrected for many tests, such as "padj", "q_value", "FDR_BH" or "Bonferroni". */
export function isCorrectedPValue(name: string): boolean {
  const words = toWords(name);
  if (words.some((word) => NOT_A_RESULT.test(word))) return false;
  // "adjusted" alone is not enough: "adjusted_mean" is not a p-value.
  const isPValue = words.some((word) => /^p(val(ue)?)?$/.test(word));
  return words.some((word) => /^(padj(ust(ed)?)?|q|qval(ue)?|fdr|bh|bonferroni|holm)$/.test(word) || (isPValue && /^(adj(ust(ed)?)?|corrected)$/.test(word)));
}

/**
 * True for p-values. "p" must be a word of its own, as in "P.Value" or "Pr(>F)", because "power" and "proportion" also start with it.
 * Columns that already hold -log10(p) say "log" in their name or have values above 1.
 */
export function isPValueColumn(name: string, values: (number | null)[]): boolean {
  const words = toWords(name);
  // R writes "Pr(>F)". "PR" alone can be the precision and recall of a model.
  const isNamed = /pval|padj|fdr|qval/i.test(name) || words.includes('p') || /^pr (f|t|z|chi|chisq)$/.test(words.join(' ')) || isCorrectedPValue(name);
  const known = values.filter((value) => value !== null);
  return isNamed && !IS_SHARE.test(words.join(' ')) && !words.some((word) => NOT_A_RESULT.test(word)) && !holdsLogarithms(name) && known.length > 0 && known.every((value) => value >= 0 && value <= 1);
}

/** Turns a p-value into -log10(p), so that a smaller p-value is drawn higher. The logarithm of 0 is infinite, so 0 becomes the smallest number of a computer. */
export function negativeLog10(p: number): number {
  // Adding 0 turns "-0" (the result for p = 1) into a plain 0.
  return -Math.log10(Math.max(p, Number.MIN_VALUE)) + 0;
}

/** Sorts chromosomes the way genomes are read: 1, 2, … 22, X, Y, MT. */
export function compareChromosomes(a: string, b: string): number {
  const special = ['X', 'Y', 'M', 'MT'];
  const rank = (name: string) => {
    const number = Number(name);
    if (Number.isFinite(number)) return number;
    const index = special.indexOf(name.toUpperCase());
    return index >= 0 ? 1000 + index : 2000;
  };
  return rank(a) - rank(b) || ascending(a, b);
}
