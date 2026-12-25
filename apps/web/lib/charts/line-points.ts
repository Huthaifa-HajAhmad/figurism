import { flatRollup } from 'd3';
import { isDateValue } from '../parser/column-inference';
import { createDateReader } from './dates';
import { describeLeftOut, describeLimits, describeUnusableRows } from './left-out';
import { isLimit, readMeasurement } from './limits';
import { findNaturalOrder } from './natural-order';
import { readLabel, readNumber, type Row } from './values';

export interface Point {
  x: number | string;
  y: number;
}

export type XKind = 'number' | 'date' | 'category';

export function findXKind(values: unknown[]): XKind {
  const present = values.filter((value) => readLabel(value) !== null);
  if (present.every((value) => !(value instanceof Date) && readNumber(value) !== null)) return 'number';
  return present.every((value) => isDateValue(value, String(value))) ? 'date' : 'category';
}

/** The names on the x axis. Names such as "Week 0" and "Week 4" follow their order, as numbers and dates do. Other names stay as in the table. */
export function orderXNames(points: Point[]): string[] {
  const names = [...new Set(points.map(({ x }) => String(x)))];
  const natural = findNaturalOrder(names);
  return natural?.isSorted ? natural.order : names;
}

/** The function that reads the x values, or null when the dates of the column can be read in two ways. */
export function createXReader(kind: XKind, values: unknown[]): ((value: unknown) => number | string | null) | null {
  if (kind === 'number') return readNumber;
  return kind === 'category' ? readLabel : createDateReader(values);
}

/**
 * Reads the points of all lines, and the notes about cells that are not in the figure as they are in the table.
 * The mean of repeated measurements needs exact values, so a table with repeats leaves out limits such as "<20".
 */
export function readLinePoints(
  data: Row[],
  readX: (value: unknown) => number | string | null,
  { x: xKey, y: yKey, group: groupKey }: { x: string; y: string; group?: string }
) {
  const readable = data.filter((row) => readX(row[xKey]) !== null && readMeasurement(row[yKey]));
  const groupOf = (row: Row) => (groupKey && readLabel(row[groupKey])) || '';
  // Beside named lines, a line without a name would be a mystery. A column without any name means that there is one line.
  const named = readable.filter(groupOf);
  const rows = named.length > 0 ? named : readable;
  const isRepeated = flatRollup(rows, (list) => list.length, groupOf, (row) => readX(row[xKey])).length < rows.length;
  const used = isRepeated ? rows.filter((row) => !isLimit(row[yKey])) : rows;
  return {
    points: used.map((row) => ({ x: readX(row[xKey])!, y: readMeasurement(row[yKey])!.value, group: groupOf(row) })),
    notes: [
      describeUnusableRows(data.length - readable.length, [xKey, yKey]),
      rows.length < readable.length ? describeLeftOut(readable.length - rows.length, ['value', 'values'], 'a group name') : '',
      describeLimits(rows, [yKey], isRepeated ? 'left out' : 'drawn'),
    ],
  };
}
