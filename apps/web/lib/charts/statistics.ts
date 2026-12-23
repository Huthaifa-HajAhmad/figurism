import { ascending, deviation, extent, group, mean, quantileSorted, range } from 'd3';
import { readNumber } from './values';

export interface SurvivalRecord {
  time: number;
  /** true = the event happened (for example death), false = censored (the patient left the study before it). */
  event: boolean;
}

export interface SurvivalPoint {
  time: number;
  survival: number;
}

/**
 * Kaplan-Meier survival estimate. At each event time the survival is multiplied by
 * (1 - events / patients at risk). Censored patients count as "at risk" until they leave.
 */
export function kaplanMeier(records: SurvivalRecord[]): { steps: SurvivalPoint[]; censored: SurvivalPoint[] } {
  const steps: SurvivalPoint[] = [{ time: 0, survival: 1 }];
  const censored: SurvivalPoint[] = [];
  let atRisk = records.length;
  let survival = 1;

  const byTime = [...group(records, (record) => record.time)].sort(([a], [b]) => a - b);
  for (const [time, atThisTime] of byTime) {
    const events = atThisTime.filter((record) => record.event).length;
    if (events > 0) {
      survival *= 1 - events / atRisk;
      steps.push({ time, survival });
    }
    for (let i = events; i < atThisTime.length; i++) censored.push({ time, survival });
    atRisk -= atThisTime.length;
  }

  // The curve continues to the last patient, also when that patient was censored.
  const lastTime = byTime.at(-1)?.[0] ?? 0;
  if (lastTime > steps[steps.length - 1].time) steps.push({ time: lastTime, survival });
  return { steps, censored };
}

const EVENT_WORDS = /^(1|true|yes|y|event|died|dead|death|deceased)$/;
const CENSORED_WORDS = /^(0|false|no|n|censored|alive|living)$/;

/**
 * Reads an event column. It understands 1/0, true/false, words such as "died" and "alive",
 * TCGA values such as "1:DECEASED", and the 1/2 coding of the R package "survival".
 * Unknown values give null.
 */
export function parseEvents(values: unknown[]): (boolean | null)[] {
  const usesOneAndTwo = values.some((value) => readNumber(value) === 2);
  return values.map((value) => {
    if (usesOneAndTwo) {
      const number = readNumber(value);
      return number === 2 ? true : number === 1 ? false : null;
    }
    const text = String(value ?? '').trim().toLowerCase().replace(/^([01]):.*$/, '$1');
    if (EVENT_WORDS.test(text)) return true;
    return CENSORED_WORDS.test(text) ? false : null;
  });
}

/** The error that a bar shows: standard deviation, standard error of the mean, or 95% confidence interval. */
export type ErrorKind = 'sd' | 'sem' | 'ci95';

/**
 * The share of a t distribution that lies between -t and t. This is the exact formula for whole
 * degrees of freedom (Abramowitz and Stegun, 26.7.3 and 26.7.4).
 */
function tCentralShare(t: number, degrees: number): number {
  const angle = Math.atan(t / Math.sqrt(degrees));
  const cos2 = Math.cos(angle) ** 2;
  const isOdd = degrees % 2 === 1;
  let term = isOdd ? Math.cos(angle) : 1;
  let sum = degrees === 1 ? 0 : term;
  for (let k = isOdd ? 3 : 2; k <= degrees - 2; k += 2) {
    term *= (cos2 * (k - 1)) / k;
    sum += term;
  }
  return isOdd ? (2 / Math.PI) * (angle + Math.sin(angle) * sum) : Math.sin(angle) * sum;
}

/** The t value for a two-sided 95% confidence interval. The search halves the range until it is exact. */
export function tCriticalValue(degrees: number): number {
  let [low, high] = [0, 13];
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2;
    if (tCentralShare(middle, degrees) < 0.95) low = middle;
    else high = middle;
  }
  return high;
}

/** The mean and its error. One value has no spread, so its error is null and not zero. */
export function meanWithError(values: number[], kind: ErrorKind): { mean: number; n: number; error: number | null } {
  const n = values.length;
  const average = mean(values) ?? NaN;
  const spread = deviation(values);
  if (spread === undefined) return { mean: average, n, error: null };
  const standardError = spread / Math.sqrt(n);
  const errors = { sd: () => spread, sem: () => standardError, ci95: () => tCriticalValue(n - 1) * standardError };
  return { mean: average, n, error: errors[kind]() };
}

export interface BoxSummary {
  q1: number;
  median: number;
  q3: number;
  low: number;
  high: number;
  outliers: number[];
}

/**
 * The numbers of a Tukey box plot. The whiskers end at the last data points within
 * 1.5 times the height of the box. Points further away are outliers.
 */
export function boxSummary(values: number[]): BoxSummary {
  const sorted = [...values].sort(ascending);
  const quartile = (share: number) => quantileSorted(sorted, share) ?? 0;
  const [q1, median, q3] = [quartile(0.25), quartile(0.5), quartile(0.75)];
  const reach = 1.5 * (q3 - q1);
  const inside = sorted.filter((value) => value >= q1 - reach && value <= q3 + reach);
  return {
    q1,
    median,
    q3,
    low: inside[0],
    high: inside[inside.length - 1],
    outliers: sorted.filter((value) => value < inside[0] || value > inside[inside.length - 1]),
  };
}

const DENSITY_POINTS = 80;

/**
 * The smooth outline of a violin plot (Gaussian kernel density estimate). The amount of smoothing
 * follows Silverman's rule, so it fits data of any size, from 0-1 scores to thousands.
 * By default the curve ends at the smallest and largest value. "extraBandwidths" extends it.
 */
export function densityCurve(values: number[], extraBandwidths = 0): { value: number; density: number }[] {
  const spread = deviation(values) ?? 0;
  if (spread === 0) return [];
  const { q1, q3 } = boxSummary(values);
  const robustSpread = q3 > q1 ? Math.min(spread, (q3 - q1) / 1.34) : spread;
  const bandwidth = 0.9 * robustSpread * values.length ** -0.2;

  const [lowest, highest] = extent(values) as [number, number];
  const from = lowest - extraBandwidths * bandwidth;
  const to = highest + extraBandwidths * bandwidth;
  const bell = (distance: number) => Math.exp(-0.5 * (distance / bandwidth) ** 2) / (bandwidth * Math.sqrt(2 * Math.PI));

  return range(DENSITY_POINTS + 1).map((i) => {
    const value = from + ((to - from) * i) / DENSITY_POINTS;
    return { value, density: mean(values, (v) => bell(value - v)) ?? 0 };
  });
}

export interface RocPoint {
  fpr: number;
  tpr: number;
}

/** Orders the points of a ROC curve, adds its two ends, and calculates the area under it (AUC). */
export function rocCurve(input: RocPoint[]): { points: RocPoint[]; auc: number } {
  const points = [...input].sort((a, b) => a.fpr - b.fpr || a.tpr - b.tpr);
  if (points[0]?.fpr !== 0 || points[0].tpr !== 0) points.unshift({ fpr: 0, tpr: 0 });
  const last = points[points.length - 1];
  if (last.fpr !== 1 || last.tpr !== 1) points.push({ fpr: 1, tpr: 1 });

  const auc = points
    .slice(1)
    .reduce((area, point, i) => area + ((point.fpr - points[i].fpr) * (point.tpr + points[i].tpr)) / 2, 0);
  return { points, auc };
}

