import { readMeasurement } from './limits';
import { isPValueColumn, type Row } from './values';

/** The most striking rows of a column: the smallest p-values, or the largest values of any other column. */
export function findTopRows<T extends Row>(rows: T[], column: string, count: number): T[] {
  const values = new Map(rows.map((row) => [row, readMeasurement(row[column])?.value ?? null]));
  const direction = isPValueColumn(column, [...values.values()]) ? 1 : -1;
  return rows
    .filter((row) => values.get(row) !== null)
    .sort((a, b) => direction * (values.get(a)! - values.get(b)!))
    .slice(0, count);
}
