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
 * "name" can be a group or a label, "subject" is a patient or an animal, and "flag" is a yes or no in numbers.
 */
export type ColumnRole = 'measure' | 'attribute' | 'error' | 'p' | 'date' | 'name' | 'subject' | 'flag' | 'empty';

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

function roleOfNumbers(name: string, numbers: number[], entryCount: number, filledCount: number): ColumnRole {
  if (nameKindOf(name) === 'subject' || (nameKindOf(name) === 'unclear' && entryCount === filledCount)) return 'subject';
  if (toWords(name).some((word) => ERROR_WORDS.test(word))) return 'error';
  if (/p|q|fdr/i.test(name) && toWords(name).some((word) => /^(p|q|fdr|padj|pval|pvalue|qval|qvalue)$/.test(word)) && isPValueColumn(name, numbers)) return 'p';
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
    if (inferredType === 'numerical') return roleOfNumbers(name, numbers, entries.length, labels.length);
    return nameKindOf(name) === 'subject' ? 'subject' : 'name';
  };
  return { name, profile, role: role(), entries, numbers, filledCount: labels.length };
}

export const withRole = ({ columns }: TableFacts, ...roles: ColumnRole[]) => columns.filter(({ role }) => roles.includes(role));

/** Fewer rows than this for each entry are single things, and not groups. */
const FEWEST_IN_GROUP = 2;
/** More groups than this do not fit beside each other. */
const MOST_GROUPS = 20;

/** The columns that sort the rows into groups, such as a treatment. */
export const groupColumns = (facts: TableFacts) =>
  withRole(facts, 'name').filter(({ entries, filledCount }) => entries.length >= 2 && entries.length <= MOST_GROUPS && filledCount >= entries.length * FEWEST_IN_GROUP);

/** The rows of each combination of entries. Rows with an empty cell are left out. */
export function rowsByEntries(rows: Row[], columns: string[]): Row[][] {
  const complete = rows.filter((row) => columns.every((column) => readLabel(row[column]) !== null));
  const keyOf = columns.length === 1 ? (row: Row) => readLabel(row[columns[0]]) : (row: Row) => JSON.stringify(columns.map((column) => readLabel(row[column])));
  return [...group(complete, keyOf).values()];
}

/** Words for a time. A visit always has the same day, but the day is still a measurement of its own. */
const TIME_NAME = /^(time|timepoint|minutes?|mins?|hours?|hrs?|days?|weeks?|months?|years?)$/;
export const isTimeName = (name: string) => toWords(name).some((word) => TIME_NAME.test(word));

/** True when a number is the same in all rows of each entry of a repeated name. */
function isAttribute(rows: Row[], column: ColumnFacts, others: ColumnFacts[]): boolean {
  if (column.role !== 'measure' || isTimeName(column.name)) return false;
  return others.some(({ name, role, entries, filledCount }) =>
    (role === 'name' || role === 'subject') && filledCount >= entries.length * FEWEST_IN_GROUP &&
    rowsByEntries(rows, [name]).every((same) => new Set(same.map((row) => readLabel(row[column.name]))).size === 1));
}

export function readTableFacts({ headers, rows, columns }: SuggestableTable): TableFacts {
  const records = rowsToRecords(headers, rows);
  const found = columns.map((profile) => readColumn(records, profile));
  return { rows: records, columns: found.map((column) => (isAttribute(records, column, found) ? { ...column, role: 'attribute' } : column)) };
}
