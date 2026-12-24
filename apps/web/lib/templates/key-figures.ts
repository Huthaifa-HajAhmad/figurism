import { hasBothResults, readScoreGroups } from '../charts/roc';
import { parseEvents } from '../charts/statistics';
import { holdsLogarithms, readLabel, readNumber } from '../charts/values';
import { readMeasurement } from '../charts/limits';
import type { TableFacts } from './table-facts';

/**
 * Specialized figures need columns with a certain meaning. Their names were found already; these checks look at the values.
 * Each one gives the reason with facts from the table, or null when the values do not fit.
 */
type Check = (facts: TableFacts, mappings: Record<string, string>) => string | null;

const read = ({ rows }: TableFacts, column: string) => rows.map((row) => readMeasurement(row[column])?.value ?? null).filter((value) => value !== null);
const labels = ({ rows }: TableFacts, column: string) => rows.map((row) => readLabel(row[column])).filter((label) => label !== null);
const isShare = (value: number) => value >= 0 && value <= 1;
const isCount = (value: number) => Number.isInteger(value) && value > 0;
const CHROMOSOME = /^(chr)?([1-9]|1\d|2[0-6]|x|y|xy|m|mt)$/i;

const survival: Check = (facts, { time, event }) => {
  const times = read(facts, time);
  const events = parseEvents(facts.rows.map((row) => row[event])).filter((value) => value !== null);
  // One unknown word can be a typing error. Many of them mean that the column holds something else.
  const isEvent = events.length >= 0.9 * labels(facts, event).length && events.includes(true);
  const isRepeated = facts.columns.some(({ role, entries, filledCount }) => role === 'subject' && entries.length < filledCount);
  if (!isEvent || isRepeated || times.some((value) => value < 0)) return null;
  return `"${time}" holds times, and "${event}" says for ${events.length} rows if the event happened (${events.filter(Boolean).length} times).`;
};

const volcano: Check = (facts, { x, y }) => {
  const values = read(facts, y);
  if (values.length === 0 || !(values.every(isShare) || (holdsLogarithms(y) && values.every((value) => value >= 0)))) return null;
  return `"${x}" holds the change and "${y}" the p value of ${facts.rows.length} rows.`;
};

const manhattan: Check = (facts, { chromosome, position, pvalue }) => {
  const names = labels(facts, chromosome);
  const fits = names.length > 0 && names.every((name) => CHROMOSOME.test(name)) && read(facts, position).every((value) => Number.isInteger(value) && value >= 0);
  const values = read(facts, pvalue);
  if (!fits || !(values.every(isShare) || holdsLogarithms(pvalue))) return null;
  const count = new Set(names).size;
  return `"${pvalue}" has ${values.length} p values at positions on ${count} ${count === 1 ? 'chromosome' : 'chromosomes'}.`;
};

const forest: Check = ({ rows }, { effect, ci_lower: lower, ci_upper: upper }) => {
  const limits = rows.map((row) => [lower, effect, upper].map((column) => readNumber(row[column]))).filter((values) => values.every((value) => value !== null));
  if (limits.length === 0 || limits.some(([low, value, high]) => low! > value! || value! > high!)) return null;
  return `"${effect}" lies between "${lower}" and "${upper}" in ${limits.length} rows, as an effect with its confidence interval.`;
};

const roc: Check = (facts, { fpr, tpr, score, outcome, group }) => {
  if (fpr && tpr) return [...read(facts, fpr), ...read(facts, tpr)].every(isShare) ? `"${fpr}" and "${tpr}" hold the rates of a ROC curve.` : null;
  const groups = readScoreGroups(facts.rows, { score, outcome, group }).filter(hasBothResults);
  return groups.length > 0 ? `"${score}" is a number, and "${outcome}" says who has the event. A ROC curve shows how well the one tells the other.` : null;
};

const lollipop: Check = (facts, { pos, count }) => {
  const [positions, counts] = [read(facts, pos), read(facts, count)];
  return positions.length > 0 && positions.every(isCount) && counts.every(isCount) ? `"${count}" counts the changes at ${new Set(positions).size} positions in "${pos}".` : null;
};

/** Sex and disease alone describe patients. Only a parent in the table, or the first patient of the family, makes them a family. */
const pedigree: Check = (facts, { individualId, paternalId, maternalId, proband }) => {
  const names = labels(facts, individualId);
  if (new Set(names).size < names.length) return null;
  const parents = [paternalId, maternalId].filter((column) => column && labels(facts, column).some((name) => names.includes(name)));
  if (parents.length > 0) return `${parents.map((column) => `"${column}"`).join(' and ')} ${parents.length > 1 ? 'name' : 'names'} other rows of "${individualId}", so the rows are a family.`;
  return proband ? `"${proband}" marks the first patient of a family.` : null;
};

const embedding: Check = (facts, { dim1, dim2 }) => `"${dim1}" and "${dim2}" are the coordinates of ${facts.rows.length} samples or cells.`;

/** "name" and "odds_ratio" can be anything. Only the number of genes or the p-value makes them pathways. */
const enrichment: Check = (facts, { pathway, ratio, size, significance }) => {
  const names = labels(facts, pathway);
  if (!(size || significance) || new Set(names).size < names.length) return null;
  return `"${pathway}" names ${names.length} pathways, with "${ratio}" and "${significance ?? size}" for each.`;
};

export const KEY_FIGURES: Record<string, Check> = {
  'kaplan-meier': survival, 'volcano-plot': volcano, 'manhattan-plot': manhattan, 'forest-plot': forest, 'roc-curve': roc,
  'mutation-lollipop': lollipop, 'pedigree-tree': pedigree, 'embedding-plot': embedding, 'enrichment-dot-plot': enrichment,
};
