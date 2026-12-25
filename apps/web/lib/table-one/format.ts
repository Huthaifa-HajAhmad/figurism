import { max } from 'd3';

/** Stands in a cell that has nothing to show, for example the SD of one value. */
export const NOTHING = '—';

const decimalsOf = (value: number) => String(value).split('e')[0].split('.')[1]?.length ?? 0;

export interface Decimals {
  /** For a mean, an SD, a median and quartiles. */
  calculated: number;
  /** For the lowest and the highest value, which are in the data as they are. */
  measured: number;
}

/**
 * One decimal, or two when the data has them. The SD keeps two digits that count,
 * because a concentration of 0.0012 would otherwise be shown as 0.0.
 */
export function chooseDecimals(values: number[], spread: number | undefined): Decimals {
  const inData = Math.min(2, max(values, decimalsOf) ?? 0);
  const forSpread = spread ? 1 - Math.floor(Math.log10(spread)) : 0;
  const calculated = Math.min(12, Math.max(1, inData, forSpread));
  return { calculated, measured: Math.min(calculated, max(values, decimalsOf) ?? 0) };
}

/** "12 (40.0%)". A small share is never written as nothing, and almost all never as all. */
export function formatCount(count: number, total: number): string {
  if (total === 0) return NOTHING;
  const percent = (100 * count) / total;
  const text = percent > 0 && percent < 0.1 ? '<0.1' : percent > 99.9 && percent < 100 ? '>99.9' : percent.toFixed(1);
  return `${count} (${text}%)`;
}
