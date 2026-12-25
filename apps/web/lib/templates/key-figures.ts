import { hasBothResults, readScoreGroups } from '../charts/roc';
import { parseEvents } from '../charts/statistics';
import { countChanges, MOST_KINDS } from '../charts/oncoprint';
import { createMemberReader, MOST_SETS, readOverlaps } from '../charts/overlaps';
import { readRatio } from '../charts/enrichment';
import { holdsLogarithms, isPValueColumn, readLabel, readNumber, type Row } from '../charts/values';
import { readMeasurement } from '../charts/limits';
import { toWords } from './column-words';
import { rowsByEntries, withRole, type TableFacts } from './table-facts';

/**
 * Specialized figures need columns with a certain meaning. Their names were found already; these checks look at the values.
 * Each one gives the reason with facts from the table, or null when the values do not fit.
 */
type Check = (facts: TableFacts, mappings: Record<string, string>) => string | null;

const read = ({ rows }: TableFacts, column: string) => rows.map((row) => readMeasurement(row[column])?.value ?? null).filter((value) => value !== null);
const labels = ({ rows }: TableFacts, column: string) => rows.map((row) => readLabel(row[column])).filter((label) => label !== null);
/** The rows that have a number in all of these columns, so a chart can draw them. */
const countRows = ({ rows }: TableFacts, columns: string[]) => rows.filter((row) => columns.every((column) => readMeasurement(row[column]) !== null)).length;
const countOf = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`;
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
  // A column named "y" with numbers below 1 can be anything.
  if (values.length === 0 || !(isPValueColumn(y, values) || (holdsLogarithms(y) && values.every((value) => value >= 0)))) return null;
  const count = countRows(facts, [x, y]);
  return count > 0 ? `"${x}" holds the change and "${y}" the p-value of ${countOf(count, 'row')}.` : null;
};

const manhattan: Check = (facts, { chromosome, position, pvalue }) => {
  const names = labels(facts, chromosome);
  const fits = names.length > 0 && names.every((name) => CHROMOSOME.test(name)) && read(facts, position).every((value) => Number.isInteger(value) && value >= 0);
  const values = read(facts, pvalue);
  if (!fits || values.length === 0 || !(values.every(isShare) || holdsLogarithms(pvalue))) return null;
  return `"${pvalue}" has ${countOf(values.length, 'p-value')} at positions on ${countOf(new Set(names).size, 'chromosome')}.`;
};

const forest: Check = ({ rows }, { effect, ci_lower: lower, ci_upper: upper }) => {
  const limits = rows.map((row) => [lower, effect, upper].map((column) => readNumber(row[column]))).filter((values) => values.every((value) => value !== null));
  if (limits.length === 0 || limits.some(([low, value, high]) => low! > value! || value! > high!)) return null;
  return `"${effect}" lies between "${lower}" and "${upper}" in ${countOf(limits.length, 'row')}, as an effect with its confidence interval.`;
};

const roc: Check = (facts, { fpr, tpr, score, outcome, group }) => {
  if (fpr && tpr) return [...read(facts, fpr), ...read(facts, tpr)].every(isShare) ? `"${fpr}" and "${tpr}" hold the rates of a ROC curve.` : null;
  const known = parseEvents(facts.rows.map((row) => row[outcome])).filter((value) => value !== null).length;
  if (known < 0.9 * labels(facts, outcome).length) return null;
  const groups = readScoreGroups(facts.rows, { score, outcome, group }).filter(hasBothResults);
  return groups.length > 0 ? `"${score}" is a number, and "${outcome}" says who has the event. A ROC curve shows how well the one tells the other.` : null;
};

/** A "position" can also be a place on a plate. Another column about the protein, or the name itself, makes it a place in a protein. */
const isInProtein = ({ pos, count, ...others }: Record<string, string>) =>
  Object.values(others).some(Boolean) || toWords(pos).some((word) => /^(aa|amino|residue|codon|protein)$/.test(word)) || toWords(count).some((word) => /^(mutations?|recurrence|variants?)$/.test(word));

const lollipop: Check = (facts, mappings) => {
  const { pos, count } = mappings;
  const [positions, counts] = [read(facts, pos), read(facts, count)];
  return isInProtein(mappings) && positions.length > 0 && counts.length > 0 && positions.every(isCount) && counts.every(isCount) ? `"${count}" counts the changes at ${countOf(new Set(positions).size, 'position')} in "${pos}".` : null;
};

/** The column marks a few rows and leaves the others empty or says "no". A row number and a body mass index do not. */
function marksFirstPatient({ columns }: TableFacts, proband: string): boolean {
  // "charlson_index" is a number about each patient, and no index case.
  const words = toWords(proband);
  if (words.includes('index') && !words.every((word) => /^(is|index|case|patient|person|subject|individual)$/.test(word))) return false;
  const { entries, filledCount } = columns.find(({ name }) => name === proband)!;
  const hasMark = entries.some((entry) => !/^(0|no|n|false|f|-)$/i.test(entry));
  return hasMark && entries.length <= 2 && (entries.length === 2 || filledCount === 1);
}

/** Sex and disease alone describe patients. Only a parent in the table, or the first patient of the family, makes them a family. */
const pedigree: Check = (facts, { individualId, paternalId, maternalId, proband }) => {
  const names = labels(facts, individualId);
  const known = new Set(names);
  if (known.size < names.length) return null;
  const parents = [paternalId, maternalId].filter((column) => column && labels(facts, column).some((name) => known.has(name)));
  if (parents.length > 0) return `${parents.map((column) => `"${column}"`).join(' and ')} ${parents.length > 1 ? 'name' : 'names'} other rows of "${individualId}", so the rows are a family.`;
  return proband && marksFirstPatient(facts, proband) ? `"${proband}" marks the first patient of a family.` : null;
};

const embedding: Check = (facts, { dim1, dim2 }) => {
  const count = countRows(facts, [dim1, dim2]);
  return count > 0 ? `"${dim1}" and "${dim2}" are the coordinates of ${count} samples or cells.` : null;
};

/** "name" and "odds_ratio" can be anything. Only the number of genes or the p-value makes them pathways, and a confidence interval makes them effects of a study. */
const enrichment: Check = (facts, { pathway, ratio, size, significance }) => {
  const names = labels(facts, pathway);
  const ratios = facts.rows.filter((row) => readRatio(row[ratio]) !== null).length;
  const hasInterval = withRole(facts, 'error').length >= 2;
  const isMostlyFilled = (column: string) => read(facts, column).length >= 0.9 * names.length;
  const areCounts = !size || (isMostlyFilled(size) && read(facts, size).every((value) => value >= 0));
  const arePValues = !significance || (isMostlyFilled(significance) && (holdsLogarithms(significance) || read(facts, significance).every(isShare)));
  if (!areCounts || !arePValues) return null;
  if (!(size || significance) || hasInterval || new Set(names).size < names.length || ratios < 0.9 * names.length || ratios === 0 || names.length === 0) return null;
  return `"${pathway}" names ${countOf(names.length, 'pathway')}, with "${ratio}" and "${significance ?? size}" for each.`;
};

/** Only words for a sample or its number. "tumor_volume" is a measurement, and "sample_type" sorts the samples into groups. */
const SAMPLE_WORD = /^(tumou?r|normal|matched|sample|specimen|patient|case|donor|subject|participant|barcode|id|no|nr|number|name|code)s?$/;

const oncoprint: Check = ({ rows, columns }, { sample, gene, change }) => {
  const isWhole = columns.find(({ name }) => name === sample)!.numbers.every(Number.isInteger);
  if (!isWhole || !toWords(sample).every((word) => SAMPLE_WORD.test(word))) return null;
  const { sampleCount, geneCount, kinds, changes } = countChanges(rows, { sample, gene, change });
  // Entries that are different in most rows are exact changes such as "p.R175H", and not kinds of change.
  if (sampleCount < 3 || geneCount < 2 || kinds.length === 0 || kinds.length > MOST_KINDS || kinds.length * 2 > changes) return null;
  return `"${change}" names ${countOf(kinds.length, 'kind')} of change in ${geneCount} genes of ${sampleCount} samples.`;
};

/** The column says yes for some rows and no for others. A few words such as "n/d" are no answer. Other numbers are measurements, such as 2 copies. */
function saysYesOrNo({ rows }: TableFacts, column: string): boolean {
  const filled = rows.filter((row) => readLabel(row[column]) !== null);
  const answers = filled.map(createMemberReader(rows, column));
  const unclear = filled.filter((_, i) => answers[i] === null);
  return answers.includes(true) && answers.includes(false) && unclear.length < 0.1 * filled.length && unclear.every((row) => readNumber(row[column]) === null);
}

/** True when another column says something about each row, such as a change of expression. A description of each entry or list is the same in all of its rows. */
function describesRows({ rows, columns }: TableFacts, item: string, set: string): boolean {
  const groups = [item, set].map((column) => rowsByEntries(rows, [column]));
  const isSame = (list: Row[], column: string) => new Set(list.map((row) => readLabel(row[column]))).size === 1;
  return columns.some(({ name, role }) => name !== item && name !== set && role !== 'empty' && !groups.some((lists) => lists.every((list) => isSame(list, name))));
}

/** "gene_id" can hold numbers. Other whole numbers, such as the height of a "peak", name nothing. */
const holdsNames = ({ columns }: TableFacts, column: string) =>
  columns.find(({ name }) => name === column)!.numbers.length === 0 || toWords(column).at(-1) === 'id';

const FEWEST_ENTRIES = 5;

/** Lists overlap in part. A table that says more about each pair of names than yes or no holds measurements instead. */
const upset: Check = (facts, { item, set, member }) => {
  if (!holdsNames(facts, item) || (member ? !saysYesOrNo(facts, member) : describesRows(facts, item, set))) return null;
  const { sets, overlaps, itemCount } = readOverlaps(facts.rows, { item, set, member });
  const pairs = member ? 0 : sets.reduce((sum, { size }) => sum + size, 0);
  const isRepeated = !member && facts.rows.length > pairs * 1.1;
  if (isRepeated || sets.length < 2 || sets.length > MOST_SETS || itemCount < FEWEST_ENTRIES) return null;
  const inSeveral = overlaps.filter((overlap) => overlap.sets.length > 1).reduce((sum, { count }) => sum + count, 0);
  if (inSeveral === 0 || overlaps.length === 1) return null;
  return `"${set}" names ${sets.length} lists, and ${inSeveral} of ${itemCount} entries of "${item}" are in more than one.`;
};

export const KEY_FIGURES: Record<string, Check> = {
  'kaplan-meier': survival, 'volcano-plot': volcano, 'manhattan-plot': manhattan, 'forest-plot': forest, 'roc-curve': roc,
  'mutation-lollipop': lollipop, 'pedigree-tree': pedigree, 'embedding-plot': embedding, 'enrichment-dot-plot': enrichment, oncoprint, 'upset-plot': upset,
};
