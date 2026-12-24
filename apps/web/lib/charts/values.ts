import { ascending } from 'd3';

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

/** "log" must be a word of its own, or stand next to 10, "neg" or "p". It is also a part of "logrank" and "pathology". */
const LOGARITHM_NAMES = [
  /log[\W_]*10/i,
  /(?:neg|minus)[\W_]*log/i,
  /(?:^|[^a-z])[mn]?log(?:[^a-z]|$|p(?:[^a-z]|$|_?val|adj))/i,
];

/** True for a column that already holds logarithms, such as "neg_log10_p". "logrank_p" does not. */
export function holdsLogarithms(name: string): boolean {
  return LOGARITHM_NAMES.some((pattern) => pattern.test(name));
}

/** True for p-values. Columns that already hold -log10(p) say "log" in their name or have values above 1. */
export function isPValueColumn(name: string, values: (number | null)[]): boolean {
  return /(^|[^a-z])p|p.?val|padj|fdr|qval|^q/i.test(name) && !holdsLogarithms(name) && values.every((value) => value === null || value <= 1);
}

/** Below this, computers store a p-value as 0. Its logarithm would be infinite. */
const SMALLEST_P_VALUE = 1e-308;

/** Turns a p-value into -log10(p), so that a smaller p-value is drawn higher. */
export function negativeLog10(p: number): number {
  // Adding 0 turns "-0" (the result for p = 1) into a plain 0.
  return -Math.log10(Math.max(p, SMALLEST_P_VALUE)) + 0;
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
