import { group } from 'd3';
import { barName } from './bars';
import { MISSING_VALUE } from '../parser/column-inference';
import { readLabel, readNumber, type Row } from './values';

/** A group that a chart shows, with the values of its rows. */
export interface ComparedGroup {
  name: string;
  values: number[];
  /** The subject of each value, such as a patient. Only for paired tests. An empty cell and "NA" give null. */
  subjects?: (string | null)[];
}

export interface ComparisonColumns {
  /** The column with the groups, and for grouped bars a second one. */
  names: string[];
  value: string;
  /** A column with errors. The table then holds means and not single values. */
  error?: string;
}

/** The columns of the charts that compare groups. null for other charts, and while a column is missing. */
export function comparisonColumns(templateId: string, mappings: Record<string, string>): ComparisonColumns | null {
  const { x, y, group: groupColumn, value, yError } = mappings;
  // One column in both roles gives one bar for each entry.
  const hasSecond = groupColumn && groupColumn !== x;
  const found = {
    'bar-chart': { names: hasSecond ? [x, groupColumn] : [x], value: y, error: yError || undefined },
    'box-plot': { names: [x], value: y },
    'violin-plot': { names: [groupColumn], value },
  }[templateId];
  return found && found.value && found.names.every(Boolean) ? found : null;
}

/** The name of the group of a row, as a bracket uses it. null when a name is missing. */
export function groupNameOf(row: Row, names: string[]): string | null {
  const [category, second] = names.map((column) => readLabel(row[column]));
  if (category === null || second === null) return null;
  return barName(category, second ?? '');
}

function readSubject(cell: unknown): string | null {
  const label = readLabel(cell);
  return label === null || MISSING_VALUE.test(label) ? null : label;
}

/** The groups in the order of the data, with the same values that the chart draws. */
export function readComparedGroups(data: Row[], { names, value }: ComparisonColumns, subjectColumn?: string): ComparedGroup[] {
  const drawn = data.filter((row) => groupNameOf(row, names) !== null && readNumber(row[value]) !== null);
  return [...group(drawn, (row) => groupNameOf(row, names)!)].map(([name, rows]) => ({
    name,
    values: rows.map((row) => readNumber(row[value])!),
    ...(subjectColumn ? { subjects: rows.map((row) => readSubject(row[subjectColumn])) } : {}),
  }));
}

/** The same groups in the order of the chart, so that its notes name them in this order. */
export function comparedInOrder(names: string[], data: Row[], columns: ComparisonColumns, subjectColumn?: string): ComparedGroup[] {
  const byName = new Map(readComparedGroups(data, columns, subjectColumn).map((found) => [found.name, found]));
  return names.map((name) => byName.get(name)!);
}

export interface PairedValues {
  /** The values of the same subject have the same place. */
  first: number[];
  second: number[];
  /** Subjects with several values in one group. It is not clear which of them belong together. */
  repeated: number;
}

/** The values of the subjects that are in both groups. */
export function pairValues(a: ComparedGroup, b: ComparedGroup): PairedValues {
  const [first, second] = [a, b].map(({ values, subjects = [] }) => group(values.keys(), (i) => subjects[i]));
  const shared = [...first.keys()].filter((subject) => subject !== null && subject !== undefined && second.has(subject));
  const single = shared.filter((subject) => first.get(subject)!.length === 1 && second.get(subject)!.length === 1);
  return {
    first: single.map((subject) => a.values[first.get(subject)![0]]),
    second: single.map((subject) => b.values[second.get(subject)![0]]),
    repeated: shared.length - single.length,
  };
}
