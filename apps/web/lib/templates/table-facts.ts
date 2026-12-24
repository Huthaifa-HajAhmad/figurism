import { group } from 'd3';
import { readMeasurement } from '../charts/limits';
import { nameKindOf } from '../charts/subjects';
import { isPValueColumn, readLabel, type Row } from '../charts/values';
import { rowsToRecords } from '../parser/records';
import type { ColumnProfile, ParsedData } from '../parser/types';
import { toWords } from './column-words';

export type SuggestableTable = Pick<ParsedData, 'headers' | 'rows' | 'columns' | 'canvasData'>;

/**
 * What the values of a column are good for:
 * "measure" is a number that a chart can show, "error" belongs to a mean, and "p" is a p-value.
 * "attribute" is a number that belongs to a name and only repeats in its rows, such as the length of a gene.
 * "name" can be a group or a label, "subject" is a patient or an animal, "code" is a group written as a number, and "flag" is a yes or no in numbers.
 */
export type ColumnRole = 'measure' | 'attribute' | 'error' | 'p' | 'date' | 'name' | 'subject' | 'code' | 'flag' | 'empty';

export interface ColumnFacts {
  name: string;
  profile: ColumnProfile;
  role: ColumnRole;
  /** The different entries, in the order of the table. */
  entries: string[];
  /** All numbers of the column, also from limits such as "<0.001". */
  numbers: number[];
  filledCount: number;
}

export interface TableFacts {
  rows: Row[];
  columns: ColumnFacts[];
}

const ERROR_WORDS = /^(sd|sem|se|stderr|stdev|error|err|ci|lower|upper|lcl|ucl)\d*$/;

/** Only as the last word: "treatment" holds groups, and "treatment_days" holds days. */
const GROUP_WORD = /^(group|arm|treatment|cohort|cluster|condition|batch|genotype|phenotype|sex|gender|class|category|type|grade|stage)$/;
const MOST_CODES = 6;
const P_WORDS = /^(p|q|fdr|padj|pval|pvalue|qval|qvalue)$/;

/** "sample" with the numbers 1, 2 and 3 names samples. "samples" counts them, and so does "patients". */
function namesSubjects(name: string, numbers: number[]): boolean {
  const kind = nameKindOf(name);
  const isAmount = /^(mice|.*s)$/.test(toWords(name).at(-1) ?? '');
  return kind !== null && !isAmount && (kind === 'subject' || numbers.every(Number.isInteger));
}

function roleOfNumbers(name: string, numbers: number[], entryCount: number): ColumnRole {
  const words = toWords(name);
  if (namesSubjects(name, numbers)) return 'subject';
  if (words.some((word) => ERROR_WORDS.test(word))) return 'error';
  if (words.some((word) => P_WORDS.test(word)) && isPValueColumn(name, numbers)) return 'p';
  if (entryCount <= MOST_CODES && GROUP_WORD.test(words.at(-1) ?? '') && numbers.every(Number.isInteger)) return 'code';
  return entryCount === 2 && numbers.every((value) => value === 0 || value === 1) ? 'flag' : 'measure';
}

function readColumn(rows: Row[], profile: ColumnProfile): ColumnFacts {
  const { name, inferredType } = profile;
  const labels = rows.map((row) => readLabel(row[name])).filter((label) => label !== null);
  const entries = [...new Set(labels)];
  const numbers = inferredType === 'numerical' ? rows.map((row) => readMeasurement(row[name])?.value ?? null).filter((value) => value !== null) : [];
  const role = (): ColumnRole => {
    if (labels.length === 0) return 'empty';
    if (inferredType === 'date') return 'date';
    if (inferredType === 'numerical') return roleOfNumbers(name, numbers, entries.length);
    return nameKindOf(name) === 'subject' ? 'subject' : 'name';
  };
  return { name, profile, role: role(), entries, numbers, filledCount: labels.length };
}

export const withRole = ({ columns }: TableFacts, ...roles: ColumnRole[]) => columns.filter(({ role }) => roles.includes(role));

/** Fewer rows than this for each entry are single things, and not groups. */
const FEWEST_IN_GROUP = 2;
/** More groups than this do not fit beside each other. */
const MOST_GROUPS = 20;

/** A repeated "id" or "sample" is more often one subject than a group. A cell line is something that people compare. */
export const isClearName = (name: string) => nameKindOf(name) === null || toWords(name).join(' ').startsWith('cell line');

export const isRepeatedGroup = ({ entries, filledCount }: ColumnFacts) =>
  entries.length >= 2 && entries.length <= MOST_GROUPS && filledCount >= entries.length * FEWEST_IN_GROUP;

/** The columns that sort the rows into groups, such as a treatment. Names are clearer than codes such as 1 and 2. */
export function groupColumns(facts: TableFacts): ColumnFacts[] {
  const named = withRole(facts, 'name').filter(isRepeatedGroup);
  const clear = named.filter(({ name }) => isClearName(name));
  return [clear, withRole(facts, 'code').filter(isRepeatedGroup), named].find((columns) => columns.length > 0) ?? [];
}

/** The rows of each combination of entries. Rows with an empty cell are left out. */
export function rowsByEntries(rows: Row[], columns: string[]): Row[][] {
  const complete = rows.filter((row) => columns.every((column) => readLabel(row[column]) !== null));
  const keyOf = columns.length === 1 ? (row: Row) => readLabel(row[columns[0]]) : (row: Row) => JSON.stringify(columns.map((column) => readLabel(row[column])));
  return [...group(complete, keyOf).values()];
}

/** Words for a time. A visit always has the same day, but the day is still a measurement of its own. */
const TIME_NAME = /^(time|timepoint|minutes?|mins?|hours?|hrs?|days?|weeks?|months?|years?)$/;
export const isTimeName = (name: string) => toWords(name).some((word) => TIME_NAME.test(word));

/** For each row, the number of its group in a column. An empty cell gives -1. */
function readGroupIds(rows: Row[], { name, entries }: ColumnFacts): number[] {
  const ids = new Map(entries.map((entry, i) => [entry, i]));
  return rows.map((row) => ids.get(readLabel(row[name]) ?? '') ?? -1);
}

/** True when a number is the same in all rows of each group. Empty cells say nothing. It stops at the first difference, because a table can have hundreds of columns. */
function repeatsInGroups(rows: Row[], column: string, ids: number[]): boolean {
  const first = new Map<number, string>();
  let count = 0;
  for (const [i, row] of rows.entries()) {
    const label = ids[i] < 0 ? null : readLabel(row[column]);
    if (label === null) continue;
    if ((first.get(ids[i]) ?? label) !== label) return false;
    first.set(ids[i], label);
    count += 1;
  }
  return first.size > 0 && count >= first.size * FEWEST_IN_GROUP;
}

export function readTableFacts({ headers, rows, columns }: SuggestableTable): TableFacts {
  const records = rowsToRecords(headers, rows);
  const found = columns.map((profile) => readColumn(records, profile));
  const repeated = found
    .filter(({ role, entries, filledCount }) => (role === 'name' || role === 'subject') && filledCount >= entries.length * FEWEST_IN_GROUP)
    .map((column) => readGroupIds(records, column));
  const isAttribute = ({ name, role }: ColumnFacts) => role === 'measure' && !isTimeName(name) && repeated.some((ids) => repeatsInGroups(records, name, ids));
  return { rows: records, columns: found.map((column) => (isAttribute(column) ? { ...column, role: 'attribute' } : column)) };
}
