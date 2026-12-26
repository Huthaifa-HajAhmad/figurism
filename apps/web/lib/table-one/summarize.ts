import { group as groupBy, sum } from 'd3';
import { isLimit } from '../charts/limits';
import { readNumber, type Row } from '../charts/values';
import type { TableFacts } from '../templates/table-facts';
import { countEntries, findYes, readEntry, sortEntries } from './entries';
import { formatCount, formatNumbers, type NumberDisplay } from './format';
import type { Display, RowChoice, TableCell, TableOne, TableRow } from './types';

/** A count from 1 to 4 can point to a person. Zero says nothing about anybody. */
const isSmallCount = (count: number) => count > 0 && count < 5;

type Column = TableOne['columns'][number] & { rows: Row[] };
type ShownRow = RowChoice & { display: Display };

const NUMBER_NAMES: Record<NumberDisplay, string> = { 'mean-sd': 'mean (SD)', 'median-iqr': 'median (Q1–Q3)', 'median-range': 'median (min–max)' };
const isNumberDisplay = (display: Display): display is NumberDisplay => display in NUMBER_NAMES;

/** What a column of the data gives to the table. The user can still change its name, so the name comes last. */
type NameColumn = (label: string) => Pick<TableOne, 'rows' | 'notes'>;
type NameWithMissing = (label: string) => ReturnType<NameColumn> & { hasMissing: boolean };

const plural = (count: number, one: string, many: string) => (count === 1 ? `1 ${one}` : `${count} ${many}`);

/** The participants of each group, and of all groups together. */
function readColumns({ rows }: TableFacts, group: string | null): Column[] {
  if (group === null) return [{ name: 'All participants', count: rows.length, rows }];
  const grouped = rows.filter((row) => readEntry(row[group]) !== null);
  const members = groupBy(grouped, (row) => readEntry(row[group])!);
  const groups = sortEntries([...members.keys()]).map((name) => ({ name, rows: members.get(name)! }));
  return [...groups, { name: 'Total', rows: grouped }].map((column) => ({ ...column, count: column.rows.length }));
}

const readNumbers = (rows: Row[], column: string) =>
  Float64Array.from(rows.map((row) => (readEntry(row[column]) === null ? null : readNumber(row[column]))).filter((value) => value !== null)).sort();

/** Cells of a column of numbers that the calculation cannot use. */
function describeUnusedCells(rows: Row[], column: string): string[] {
  const cells = rows.map((row) => row[column]).filter((cell) => readNumber(cell) === null && readEntry(cell) !== null);
  const limits = cells.filter(isLimit);
  const texts = cells.filter((cell) => !isLimit(cell));
  return [
    ...(limits.length > 0 ? [`${plural(limits.length, 'value is only a limit', 'values are only limits')}, such as "${limits[0]}", and ${limits.length === 1 ? 'is' : 'are'} left out.`] : []),
    ...(texts.length > 0 ? [`${plural(texts.length, 'entry is no number', 'entries are no numbers')}, such as "${texts[0]}", and ${texts.length === 1 ? 'is' : 'are'} left out.`] : []),
  ];
}

function calculateNumbers(columns: Column[], column: string, display: NumberDisplay): NameColumn {
  const groups = columns.map(({ rows }) => [...readNumbers(rows, column)]);
  const texts = formatNumbers(groups, display);
  const cells = groups.map((values, i): TableCell => ({ text: texts[i], isSmall: isSmallCount(values.length) }));
  const hasRange = display === 'median-range' && groups.some((values) => values.length > 1);
  const unused = describeUnusedCells(columns.at(-1)!.rows, column);
  return (label) => ({
    rows: [{ label: `${label}, ${NUMBER_NAMES[display]}`, isDetail: false, cells, fullName: label, hasRange }],
    notes: unused.map((text) => `"${label}": ${text}`),
  });
}

function calculateEntries(columns: Column[], column: string, display: 'entries' | 'yes'): NameColumn {
  const counts = columns.map(({ rows }) => countEntries(rows, column));
  const totals = counts.map((count) => sum(count.values()));
  const entries = sortEntries([...counts.at(-1)!.keys()]);
  const cellsOf = (entry: string, showsRest: boolean) => counts.map((count, i): TableCell => {
    const value = count.get(entry) ?? 0;
    // One row for "yes" also tells how many are "no".
    return { text: formatCount(value, totals[i]), isSmall: isSmallCount(value) || (showsRest && isSmallCount(totals[i] - value)) };
  });
  const yes = display === 'yes' ? findYes(entries) : null;
  if (yes !== null) {
    const cells = cellsOf(yes, true);
    return (label) => ({ rows: [{ label: `${label}: ${yes}, n (%)`, isDetail: false, cells, fullName: `${label}: ${yes}` }], notes: [] });
  }
  const details = entries.map((entry) => ({ label: entry, isDetail: true, cells: cellsOf(entry, false) }));
  return (label) => ({
    rows: [{ label: `${label}, n (%)`, isDetail: false, cells: [], fullName: label }, ...details.map((row) => ({ ...row, fullName: `${label}: ${row.label}` }))],
    notes: [],
  });
}

/** The row for participants without a value. It appears only when there are some. A missing value alone does not point to a person. */
function countMissing(columns: Column[], column: string): Omit<TableRow, 'fullName'> | null {
  const counts = columns.map(({ rows }) => rows.filter((row) => readEntry(row[column]) === null).length);
  if (counts.every((count) => count === 0)) return null;
  return { label: 'Missing', isDetail: true, cells: counts.map((count, i) => ({ text: formatCount(count, columns[i].count), isSmall: false })) };
}

function calculateColumn(columns: Column[], column: string, display: Display): NameWithMissing {
  const nameColumn = isNumberDisplay(display) ? calculateNumbers(columns, column, display) : calculateEntries(columns, column, display);
  const missing = countMissing(columns, column);
  return (label) => {
    const { rows, notes } = nameColumn(label);
    return { rows: missing ? [...rows, { ...missing, fullName: `${label}: Missing` }] : rows, notes, hasMissing: missing !== null };
  };
}

function describeTable(shown: ShownRow[], hasMissing: boolean, leftOut: number, group: string | null): string[] {
  const uses = (...displays: Display[]) => shown.some(({ display }) => displays.includes(display));
  const terms = [
    ...(uses('mean-sd') ? ['SD: standard deviation'] : []), ...(uses('median-iqr') ? ['Q1–Q3: first to third quartile'] : []),
    ...(uses('median-range') ? ['min–max: lowest to highest value'] : []),
  ];
  return [
    ...(terms.length > 0 ? [`${terms.join('; ')}.`] : []),
    ...(hasMissing && uses('entries', 'yes') ? ['Percentages of the entries leave out missing values. The percentage of missing values is of all participants in the column.'] : []),
    ...(leftOut > 0 ? [`${plural(leftOut, 'row', 'rows')} without an entry in "${group}" ${leftOut === 1 ? 'is' : 'are'} left out.`] : []),
  ];
}

/**
 * Sorts the participants into groups, and gives the function that writes Table 1. Each row of the data counts as one participant.
 * The function remembers each column that it calculated, because a large table would otherwise be calculated again for every letter of a new name.
 */
export function prepareTableOne(facts: TableFacts, group: string | null): (choices: RowChoice[]) => TableOne {
  const columns = readColumns(facts, group);
  const leftOut = facts.rows.length - columns.at(-1)!.count;
  const calculated = new Map<string, NameWithMissing>();
  const calculate = (column: string, display: Display) => {
    const key = JSON.stringify([column, display]);
    const found = calculated.get(key) ?? calculateColumn(columns, column, display);
    calculated.set(key, found);
    return found;
  };
  return (choices) => {
    const shown = choices.filter((choice): choice is ShownRow => choice.isIncluded && choice.display !== null && choice.column !== group);
    const parts = shown.map(({ column, display, label }) => calculate(column, display)(label));
    const rows = parts.flatMap((part) => part.rows);
    const hasMissing = parts.some((part) => part.hasMissing);
    return {
      columns: columns.map(({ name, count }) => ({ name, count })),
      rows,
      notes: [...describeTable(shown, hasMissing, leftOut, group), ...parts.flatMap(({ notes }) => notes)],
    };
  };
}

export const buildTableOne = (facts: TableFacts, group: string | null, choices: RowChoice[]): TableOne => prepareTableOne(facts, group)(choices);
