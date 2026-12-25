import { ascending, deviation, extent, group, mean, quantileSorted, range, sum } from 'd3';
import { normalTail } from './distributions';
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

/** A step of the curve with its 95% confidence interval. When nobody is left, there is no interval. */
export interface SurvivalStep extends SurvivalPoint {
  lower: number | null;
  upper: number | null;
}

/** 95% of a normal distribution lie within this many standard errors. */
const NORMAL_95 = 1.959964;

/** The interval on the scale of the logarithm, which is the default of survfit in R. "variance" is the sum of Greenwood. */
function survivalLimits(survival: number, variance: number): Pick<SurvivalStep, 'lower' | 'upper'> {
  if (survival === 0) return { lower: null, upper: null };
  const reach = Math.exp(NORMAL_95 * Math.sqrt(variance));
  return { lower: survival / reach, upper: Math.min(1, survival * reach) };
}

/**
 * Kaplan-Meier survival estimate. At each event time the survival is multiplied by
 * (1 - events / patients at risk). Censored patients count as "at risk" until they leave.
 */
export function kaplanMeier(records: SurvivalRecord[]): { steps: SurvivalStep[]; censored: SurvivalPoint[] } {
  const steps: SurvivalStep[] = [{ time: 0, survival: 1, lower: 1, upper: 1 }];
  const censored: SurvivalPoint[] = [];
  let atRisk = records.length;
  let survival = 1;
  let variance = 0;

  const byTime = [...group(records, (record) => record.time)].sort(([a], [b]) => a - b);
  for (const [time, atThisTime] of byTime) {
    const events = atThisTime.filter((record) => record.event).length;
    if (events > 0) {
      survival *= 1 - events / atRisk;
      variance += events / (atRisk * (atRisk - events));
      steps.push({ time, survival, ...survivalLimits(survival, variance) });
    }
    for (let i = events; i < atThisTime.length; i++) censored.push({ time, survival });
    atRisk -= atThisTime.length;
  }

  // The curve continues to the last patient, also when that patient was censored.
  const lastTime = byTime.at(-1)?.[0] ?? 0;
  if (lastTime > steps[steps.length - 1].time) steps.push({ ...steps[steps.length - 1], time: lastTime });
  return { steps, censored };
}

export interface MedianSurvival {
  /** null means that the curve never falls to 50%, so the study does not show the median. */
  median: number | null;
  lower: number | null;
  upper: number | null;
}

/** The time when half of the patients had the event. Its 95% limits are the times when the limits of the curve reach 50%, as in R. */
export function medianSurvival(steps: SurvivalStep[]): MedianSurvival {
  const reachesHalf = (line: 'survival' | 'lower' | 'upper') => {
    const tolerance = 1e-9;
    const below = steps.filter((step) => step[line] !== null && step[line] <= 0.5 + tolerance);
    if (below.length === 0) return null;
    const first = below[0][line]!;
    const next = below.find((step) => step[line]! < first - tolerance);
    // A curve that stays at exactly 50% for a while has no single time, so R takes the middle.
    return Math.abs(first - 0.5) < tolerance && next ? (below[0].time + next.time) / 2 : below[0].time;
  };
  return { median: reachesHalf('survival'), lower: reachesHalf('lower'), upper: reachesHalf('upper') };
}

/** How many patients are still in the study just before each time. */
export function countAtRisk(records: SurvivalRecord[], times: number[]): number[] {
  return times.map((time) => records.filter((record) => record.time >= time).length);
}

/**
 * The chance that a chi-square value is larger than "value", which is the p-value of a chi-square test.
 * It starts with the formula for 1 or 2 degrees of freedom and adds one term for every two more.
 */
export function chiSquareTail(value: number, degrees: number): number {
  // Rounding can give a tiny value below 0 for groups without any difference.
  const half = Math.max(0, value) / 2;
  const isOdd = degrees % 2 === 1;
  // With 1 degree of freedom, it is the square of a value from the normal distribution.
  let tail = isOdd ? normalTail(Math.sqrt(2 * half)) : Math.exp(-half);
  let term = isOdd ? Math.exp(-half) * Math.sqrt(half) * (2 / Math.sqrt(Math.PI)) : Math.exp(-half) * half;
  for (let k = isOdd ? 1 : 2; k < degrees; k += 2) {
    tail += term;
    term *= half / (k / 2 + 1);
  }
  // Rounding can add up to a tiny bit more than 1.
  return Math.min(1, tail);
}

/** Solves "matrix * x = right" with Gaussian elimination. null means that there is no single solution. */
function solve(matrix: number[][], right: number[]): number[] | null {
  const rows = matrix.map((row, i) => [...row, right[i]]);
  for (let i = 0; i < rows.length; i++) {
    const best = range(i, rows.length).reduce((a, b) => (Math.abs(rows[b][i]) > Math.abs(rows[a][i]) ? b : a));
    [rows[i], rows[best]] = [rows[best], rows[i]];
    if (Math.abs(rows[i][i]) < 1e-12) return null;
    rows.forEach((row, j) => {
      if (j === i) return;
      const factor = row[i] / rows[i][i];
      rows[j] = row.map((cell, column) => cell - factor * rows[i][column]);
    });
  }
  return rows.map((row, i) => row[rows.length] / row[i]);
}

export interface LogRankResult {
  chiSquare: number;
  degrees: number;
  p: number;
}

/**
 * The log-rank test: do the groups have the same survival? At each event time it compares the events
 * of a group with the number expected if all groups were equal. null means that there is nothing to compare.
 */
export function logRankTest(groups: SurvivalRecord[][]): LogRankResult | null {
  const eventTimes = [...new Set(groups.flat().filter((record) => record.event).map((record) => record.time))];
  // A group that left the study before the first event says nothing. The R function survdiff leaves it out too.
  const compared = groups.filter((records) => records.some((record) => eventTimes.some((time) => record.time >= time)));
  const degrees = compared.length - 1;
  if (degrees < 1) return null;

  // The last group follows from the others, so the test uses all groups but one.
  const difference = Array<number>(degrees).fill(0);
  const variance = range(degrees).map(() => Array<number>(degrees).fill(0));
  for (const time of eventTimes) {
    const atRisk = compared.map((records) => countAtRisk(records, [time])[0]);
    const events = compared.map((records) => records.filter((record) => record.event && record.time === time).length);
    const [allAtRisk, allEvents] = [sum(atRisk), sum(events)];
    const spread = allAtRisk > 1 ? (allEvents * (allAtRisk - allEvents)) / (allAtRisk - 1) : 0;
    for (let i = 0; i < degrees; i++) {
      const share = atRisk[i] / allAtRisk;
      difference[i] += events[i] - allEvents * share;
      for (let j = 0; j < degrees; j++) variance[i][j] += spread * share * ((i === j ? 1 : 0) - atRisk[j] / allAtRisk);
    }
  }
  const solution = solve(variance, difference);
  if (!solution) return null;
  const chiSquare = sum(solution, (value, i) => value * difference[i]);
  return { chiSquare, degrees, p: chiSquareTail(chiSquare, degrees) };
}

const EVENT_WORDS = /^(1|true|yes|y|event|died|dead|death|deceased)$/;
/** Numbers that often stand for a missing answer. */
const MISSING_CODES = [9, 99, 999, -9, -99, -999];
const CENSORED_WORDS = /^(0|false|no|n|censored|alive|living)$/;

/**
 * Reads an event column. It understands 1/0, true/false, words such as "died" and "alive",
 * TCGA values such as "1:DECEASED", and the 1/2 coding of the R package "survival".
 * Unknown values give null. A column with 2 and also another number, such as 0 or 3, gives only null: the 2 can be a competing event or a grade,
 * so a guess could turn patients with the event into censored ones. The same is true for a 2 beside words such as "yes".
 */
export function parseEvents(values: unknown[]): (boolean | null)[] {
  const codes = new Set(values.map(readNumber));
  const usesOneAndTwo = codes.has(2);
  const isOtherCode = (code: number | null) => code !== null && ![1, 2, ...MISSING_CODES].includes(code);
  const isWord = (value: unknown) => readNumber(value) === null && [EVENT_WORDS, CENSORED_WORDS].some((words) => words.test(String(value).trim().toLowerCase()));
  if (usesOneAndTwo && ([...codes].some(isOtherCode) || values.some(isWord))) return values.map(() => null);
  return values.map((value) => {
    if (usesOneAndTwo) {
      const number = readNumber(value);
      return number === 2 ? true : number === 1 ? false : null;
    }
    const [, code, word] = /^(?:(\d):\s*)?([\s\S]*)$/.exec(String(value ?? '').trim().toLowerCase())!;
    // The word is clearer than the number, because the numbers have two codings.
    const text = code && !EVENT_WORDS.test(word) && !CENSORED_WORDS.test(word) ? code : word;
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
 * 1.5 times the height of the box. Points further away are outliers. For a log scale, all distances are those
 * between the logarithms, because these are the distances that the figure shows.
 */
export function boxSummary(values: number[], isLog = false): BoxSummary {
  const [toScale, fromScale] = isLog ? [Math.log10, (value: number) => 10 ** value] : [Number, Number];
  const sorted = [...values].sort(ascending);
  const scaled = sorted.map(toScale);
  const quartile = (share: number) => quantileSorted(scaled, share) ?? 0;
  const [q1, median, q3] = [quartile(0.25), quartile(0.5), quartile(0.75)];
  const reach = 1.5 * (q3 - q1);
  const inside = sorted.filter((_, i) => scaled[i] >= q1 - reach && scaled[i] <= q3 + reach);
  return {
    q1: fromScale(q1),
    median: fromScale(median),
    q3: fromScale(q3),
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
