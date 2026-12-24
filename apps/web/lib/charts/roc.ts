import { ascending, bisectLeft, bisectRight, descending, groups, mean, variance } from 'd3';
import { parseEvents } from './statistics';
import { readLabel, readNumber, type Row } from './values';

/** The 97.5% point of the normal distribution, for intervals of 95%. */
const NORMAL_95 = 1.959963984540054;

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

/** One patient of a test: the measured score, and whether the patient really has the event, such as the disease. */
export interface ScoredCase {
  score: number;
  event: boolean;
}

export interface ScoreCurve {
  points: RocPoint[];
  auc: number;
  /** The 95% confidence interval of the area. Null when it cannot be calculated. */
  interval: [number, number] | null;
}

/** The share of the sorted values that are below a value. An equal value counts as one half. */
const shareBelow = (sorted: number[], value: number) =>
  (bisectLeft(sorted, value) + bisectRight(sorted, value)) / 2 / sorted.length;

/**
 * Calculates a ROC curve from one score for each patient. The area is the chance that a patient with the event has a
 * higher score than a patient without it. Its interval uses the method of DeLong, as the R package pROC does.
 * Null when all patients have the same result.
 */
export function scoreCurve(cases: ScoredCase[], isLowerEvent = false): ScoreCurve | null {
  const scoresOf = (event: boolean) =>
    cases.filter((item) => item.event === event).map(({ score }) => (isLowerEvent ? -score : score)).sort(ascending);
  const [events, others] = [scoresOf(true), scoresOf(false)];
  if (events.length === 0 || others.length === 0) return null;

  const auc = mean(events, (score) => shareBelow(others, score))!;
  const cutoffs = [...new Set([...events, ...others])].sort(descending);
  const shareFrom = (sorted: number[], cutoff: number) => (sorted.length - bisectLeft(sorted, cutoff)) / sorted.length;
  const points = cutoffs.map((cutoff) => ({ fpr: shareFrom(others, cutoff), tpr: shareFrom(events, cutoff) }));
  return { points: [{ fpr: 0, tpr: 0 }, ...points], auc, interval: areaInterval(events, others, auc) };
}

/** Without any overlap between the two groups the method gives an interval without width, which would look too certain. */
function areaInterval(events: number[], others: number[], auc: number): [number, number] | null {
  const eventVariance = variance(events, (score) => shareBelow(others, score));
  const otherVariance = variance(others, (score) => shareBelow(events, score));
  if (eventVariance === undefined || otherVariance === undefined) return null;
  const error = Math.sqrt(eventVariance / events.length + otherVariance / others.length);
  return error === 0 ? null : [Math.max(0, auc - NORMAL_95 * error), Math.min(1, auc + NORMAL_95 * error)];
}

const WITH_EVENT = /^(cases?|positive|affected|diseased?|malignant)$/;
const WITHOUT_EVENT = /^(controls?|negative|unaffected|healthy|benign)$/;

/** Reads the true result of each patient: words such as "case" and "control", and everything that an event column can hold. */
export function parseOutcomes(values: unknown[]): (boolean | null)[] {
  const events = parseEvents(values);
  return values.map((value, i) => {
    const text = String(value ?? '').trim().toLowerCase();
    if (WITH_EVENT.test(text)) return true;
    return WITHOUT_EVENT.test(text) ? false : events[i];
  });
}

/** The patients of one curve, with the name of the model. The name is empty when the table has no models. */
export interface ScoreGroup {
  name: string;
  cases: ScoredCase[];
}

/** Reads the patients with a score and a clear result, in one group for each model. */
export function readScoreGroups(data: Row[], columns: { score: string; outcome: string; group?: string }): ScoreGroup[] {
  const outcomes = parseOutcomes(data.map((row) => row[columns.outcome]));
  const patients = data.flatMap((row, i) => {
    const [score, event] = [readNumber(row[columns.score]), outcomes[i]];
    const name = (columns.group && readLabel(row[columns.group])) || '';
    return score !== null && event !== null ? [{ name, score, event }] : [];
  });
  return groups(patients, ({ name }) => name).map(([name, list]) => ({ name, cases: list.map(({ score, event }) => ({ score, event })) }));
}

/** A curve needs patients with and without the event. */
export const hasBothResults = ({ cases }: ScoreGroup) => cases.some(({ event }) => event) && cases.some(({ event }) => !event);
