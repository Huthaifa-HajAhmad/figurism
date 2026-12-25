import { ascending, deviation, group as groupBy, max, mean, min, quantileSorted } from 'd3';
import { isLimit } from '../charts/limits';
import { readNumber, type Row } from '../charts/values';
import type { TableFacts } from '../templates/table-facts';
import { countEntries, findYes, readEntry, sortEntries } from './entries';
import { chooseDecimals, formatCount, NOTHING, type Decimals } from './format';
import type { Display, RowChoice, TableCell, TableOne, TableRow } from './types';

/** A count from 1 to 4 can point to a person. Zero says nothing about anybody. */
const isSmallCount = (count: number) => count > 0 && count < 5;

type Column = TableOne['columns'][number] & { rows: Row[] };
type ShownRow = RowChoice & { display: Display };
type NumberDisplay = Exclude<Display, 'entries' | 'yes'>;

const NUMBER_NAMES: Record<NumberDisplay, string> = { 'mean-sd': 'mean (SD)', 'median-iqr': 'median (Q1–Q3)', 'median-range': 'median (min–max)' };
const isNumberDisplay = (display: Display): display is NumberDisplay => display in NUMBER_NAMES;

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
  rows.map((row) => (readEntry(row[column]) === null ? null : readNumber(row[column]))).filter((value) => value !== null);

function formatNumbers(values: number[], display: NumberDisplay, { calculated, measured }: Decimals): string {
  if (values.length === 0) return NOTHING;
  const write = (value: number, decimals = calculated) => value.toFixed(decimals);
  const sorted = [...values].sort(ascending);
  const middle = display === 'mean-sd' ? mean(values)! : quantileSorted(sorted, 0.5)!;
  // One value has no spread. Its SD is not zero.
  const spreads: Record<NumberDisplay, () => string> = {
    'mean-sd': () => write(deviation(values)!),
    'median-iqr': () => `${write(quantileSorted(sorted, 0.25)!)}–${write(quantileSorted(sorted, 0.75)!)}`,
    'median-range': () => `${write(min(values)!, measured)}–${write(max(values)!, measured)}`,
  };
  return `${write(middle)} (${values.length === 1 ? NOTHING : spreads[display]()})`;
}

/** The row for participants without a value. It appears only when there are some. A missing value alone does not point to a person. */
function missingRow(name: string, columns: Column[], column: string): TableRow[] {
  const counts = columns.map(({ rows }) => rows.filter((row) => readEntry(row[column]) === null).length);
  if (counts.every((count) => count === 0)) return [];
  const cells = counts.map((count, i) => ({ text: formatCount(count, columns[i].count), isSmall: false }));
  return [{ label: 'Missing', isDetail: true, cells, fullName: `${name}: Missing` }];
}

function numberRows({ column, label }: ShownRow, display: NumberDisplay, columns: Column[]): TableRow[] {
  const numbers = columns.map(({ rows }) => readNumbers(rows, column));
  const all = numbers.at(-1)!;
  const decimals = chooseDecimals(all, deviation(all));
  const cells = numbers.map((values): TableCell => ({ text: formatNumbers(values, display, decimals), isSmall: isSmallCount(values.length) }));
  return [{ label: `${label}, ${NUMBER_NAMES[display]}`, isDetail: false, cells, fullName: label, hasRange: display === 'median-range' }];
}

function entryRows({ column, label, display }: ShownRow, columns: Column[]): TableRow[] {
  const counts = columns.map(({ rows }) => countEntries(rows, column));
  const totals = counts.map((count) => [...count.values()].reduce((sum, value) => sum + value, 0));
  const entries = sortEntries([...counts.at(-1)!.keys()]);
  const cellsOf = (entry: string, showsRest: boolean) => counts.map((count, i): TableCell => {
    const value = count.get(entry) ?? 0;
    // One row for "yes" also tells how many are "no".
    return { text: formatCount(value, totals[i]), isSmall: isSmallCount(value) || (showsRest && isSmallCount(totals[i] - value)) };
  });
  const yes = display === 'yes' ? findYes(entries) : null;
  if (yes !== null) return [{ label: `${label}: ${yes}, n (%)`, isDetail: false, cells: cellsOf(yes, true), fullName: `${label}: ${yes}` }];
  const details = entries.map((entry) => ({ label: entry, isDetail: true, cells: cellsOf(entry, false), fullName: `${label}: ${entry}` }));
  return [{ label: `${label}, n (%)`, isDetail: false, cells: [], fullName: label }, ...details];
}

/** Cells of a column of numbers that the calculation cannot use. */
function describeUnusedCells({ column, label }: ShownRow, rows: Row[]): string[] {
  const cells = rows.map((row) => row[column]).filter((cell) => readEntry(cell) !== null);
  const limits = cells.filter(isLimit);
  const texts = cells.filter((cell) => readNumber(cell) === null && !isLimit(cell));
  return [
    ...(limits.length > 0 ? [`"${label}": ${plural(limits.length, 'value is only a limit', 'values are only limits')}, such as "${limits[0]}", and ${limits.length === 1 ? 'is' : 'are'} left out.`] : []),
    ...(texts.length > 0 ? [`"${label}": ${plural(texts.length, 'entry is no number', 'entries are no numbers')}, such as "${texts[0]}", and ${texts.length === 1 ? 'is' : 'are'} left out.`] : []),
  ];
}

function describeTable(facts: TableFacts, group: string | null, shown: ShownRow[], all: Column, hasMissing: boolean): string[] {
  const leftOut = facts.rows.length - all.count;
  const uses = (...displays: Display[]) => shown.some(({ display }) => displays.includes(display));
  const terms = [
    ...(uses('mean-sd') ? ['SD: standard deviation'] : []), ...(uses('median-iqr') ? ['Q1–Q3: first to third quartile'] : []),
    ...(uses('median-range') ? ['min–max: lowest to highest value'] : []),
  ];
  return [
    ...(terms.length > 0 ? [`${terms.join('; ')}.`] : []),
    ...(hasMissing && uses('entries', 'yes') ? ['Percentages of the entries leave out missing values. The percentage of missing values is of all participants in the column.'] : []),
    ...(leftOut > 0 ? [`${plural(leftOut, 'row', 'rows')} without an entry in "${group}" ${leftOut === 1 ? 'is' : 'are'} left out.`] : []),
    ...shown.filter(({ display }) => isNumberDisplay(display)).flatMap((row) => describeUnusedCells(row, all.rows)),
  ];
}

/** Calculates Table 1. Each row of the data counts as one participant. */
export function buildTableOne(facts: TableFacts, group: string | null, choices: RowChoice[]): TableOne {
  const columns = readColumns(facts, group);
  const shown = choices.filter((choice): choice is ShownRow => choice.isIncluded && choice.display !== null && choice.column !== group);
  const parts = shown.map((row) => ({
    rows: isNumberDisplay(row.display) ? numberRows(row, row.display, columns) : entryRows(row, columns),
    missing: missingRow(row.label, columns, row.column),
  }));
  return {
    columns: columns.map(({ name, count }) => ({ name, count })),
    rows: parts.flatMap(({ rows, missing }) => [...rows, ...missing]),
    notes: describeTable(facts, group, shown, columns.at(-1)!, parts.some(({ missing }) => missing.length > 0)),
  };
}
