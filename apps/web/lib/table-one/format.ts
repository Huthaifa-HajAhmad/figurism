import { deviation, max, mean, quantileSorted } from 'd3';
import type { Display } from './types';

/** Stands in a cell that has nothing to show, for example the SD of one value. */
const NOTHING = '—';
/** Rounding errors of a computer start behind this. */
const MOST_DECIMALS = 12;
const ROUNDING_ERROR = 1e-12;

export type NumberDisplay = Exclude<Display, 'entries' | 'yes'>;

/** "0.012" and "1.2e-7" have 3 and 8 decimals. */
function decimalsOf(value: number): number {
  const [digits, exponent = '0'] = String(value).split('e');
  return Math.max(0, (digits.split('.')[1]?.length ?? 0) - Number(exponent));
}

/** The place of the first digit that is not zero: 3 for 0.002. Larger numbers need no decimals. */
const firstDigit = (value: number) => (value === 0 ? 0 : Math.max(0, -Math.floor(Math.log10(Math.abs(value)) + 1e-9)));

function toText(value: number, decimals: number): string {
  const text = value.toFixed(decimals);
  // A tiny negative value would become "-0.0".
  return Number(text) === 0 ? text.replace('-', '') : text;
}

/** The middle and the spread of one group. "sorted" goes from the lowest to the highest value. */
function describeGroup(sorted: number[], display: NumberDisplay) {
  if (display === 'mean-sd') return { middle: mean(sorted)!, spread: deviation(sorted) };
  return { middle: quantileSorted(sorted, 0.5)!, spread: quantileSorted(sorted, 0.75)! - quantileSorted(sorted, 0.25)! };
}

/** The calculated numbers of a group that a reader could take for zero: the middle, and its spread or its quartiles. None of them is zero. */
function findSmallNumbers(sorted: number[], display: NumberDisplay): number[] {
  const { middle, spread = 0 } = describeGroup(sorted, display);
  const places = display === 'median-iqr' ? [quantileSorted(sorted, 0.25)!, middle, quantileSorted(sorted, 0.75)!] : [middle];
  // With values on both sides of zero, a middle close to zero is only their balance. The spread still shows how small they are.
  const isOneSided = sorted[0] >= 0 || sorted.at(-1)! <= 0;
  const usesSpread = display === 'mean-sd' || (display === 'median-iqr' && !isOneSided);
  // The SD of three equal values can be 1e-17, which is only a rounding error.
  const smallest = Math.max(-sorted[0], sorted.at(-1)!) * ROUNDING_ERROR;
  return [...(isOneSided ? places : []), ...(usesSpread ? [spread] : [])].filter((value) => Math.abs(value) > smallest);
}

/**
 * One decimal, or two when the data has them. Small values get more: the spread of all keeps two digits that count,
 * and no number of a group is written as zero, because a concentration of 0.0012 would otherwise be shown as 0.0.
 */
function chooseDecimals(groups: number[][], display: NumberDisplay): { calculated: number; measured: number } {
  const all = groups.at(-1)!;
  const filled = groups.filter((values) => values.length > 0);
  const inData = max(all, decimalsOf)!;
  const { middle, spread } = describeGroup(all, display);
  const size = spread || middle;
  const forSpread = size === 0 ? 0 : 1 - Math.floor(Math.log10(Math.abs(size)) + 1e-9);
  const forSmall = max(filled.flatMap((values) => findSmallNumbers(values, display)), firstDigit) ?? 0;
  const calculated = Math.min(MOST_DECIMALS, Math.max(1, Math.min(2, inData), forSpread, forSmall));
  const ends = max(filled, (values) => Math.max(firstDigit(values[0]), firstDigit(values.at(-1)!)))!;
  // The lowest and the highest value are in the data as they are.
  return { calculated, measured: Math.min(inData, MOST_DECIMALS, Math.max(calculated, ends)) };
}

/** Writes the numbers of each group, for example "52.1 (8.3)". Each list goes from the lowest to the highest value, and the last list holds all groups. */
export function formatNumbers(groups: number[][], display: NumberDisplay): string[] {
  if (groups.at(-1)!.length === 0) return groups.map(() => NOTHING);
  const { calculated, measured } = chooseDecimals(groups, display);
  return groups.map((sorted) => {
    if (sorted.length === 0) return NOTHING;
    const { middle, spread } = describeGroup(sorted, display);
    const spreads: Record<NumberDisplay, () => string> = {
      'mean-sd': () => toText(spread!, calculated),
      'median-iqr': () => [0.25, 0.75].map((share) => toText(quantileSorted(sorted, share)!, calculated)).join('–'),
      'median-range': () => [sorted[0], sorted.at(-1)!].map((value) => toText(value, measured)).join('–'),
    };
    // One value has no spread. Its SD is not zero.
    return `${toText(middle, calculated)} (${sorted.length === 1 ? NOTHING : spreads[display]()})`;
  });
}

/** "12 (40.0%)". A small share is never written as nothing, and almost all never as all. */
export function formatCount(count: number, total: number): string {
  if (total === 0) return NOTHING;
  const percent = (100 * count) / total;
  const text = percent > 0 && percent < 0.1 ? '<0.1' : percent > 99.9 && percent < 100 ? '>99.9' : percent.toFixed(1);
  return `${count} (${text}%)`;
}
