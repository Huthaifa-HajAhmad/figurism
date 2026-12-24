import { readMeasurement } from './limits';
import { isPValueColumn, type Row } from './values';

/**
 * The most striking rows of a column: the smallest p-values, or the largest values of any other column.
 * "p > 0.001" and "count < 100" have no known rank, because the real value can be far less striking than the limit.
 */
export function findTopRows<T extends Row>(rows: T[], column: string, count: number): T[] {
  const measured = rows.flatMap((row) => {
    const measurement = readMeasurement(row[column]);
    return measurement ? [{ row, ...measurement }] : [];
  });
  const isPValue = isPValueColumn(column, measured.map(({ value }) => value));
  return measured
    .filter(({ limit }) => limit !== (isPValue ? '>' : '<'))
    .sort((a, b) => (isPValue ? a.value - b.value : b.value - a.value))
    .slice(0, count)
    .map(({ row }) => row);
}
