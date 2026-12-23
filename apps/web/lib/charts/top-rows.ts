import { isPValueColumn, readNumber, type Row } from './values';

/** The most striking rows of a column: the smallest p-values, or the largest values of any other column. */
export function findTopRows<T extends Row>(rows: T[], column: string, count: number): T[] {
  const direction = isPValueColumn(column, rows.map((row) => readNumber(row[column]))) ? 1 : -1;
  return rows
    .filter((row) => readNumber(row[column]) !== null)
    .sort((a, b) => direction * (readNumber(a[column])! - readNumber(b[column])!))
    .slice(0, count);
}
