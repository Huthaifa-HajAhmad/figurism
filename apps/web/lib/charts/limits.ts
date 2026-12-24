import { readNumber } from './values';

export interface Measurement {
  value: number;
  /** "<0.001" gives 0.001 with "<": the real value is somewhere below. null means that the value is exact. */
  limit: '<' | '>' | null;
}

const LIMIT = /^\s*([<>≤≥])=?\s*(.+)$/;

/**
 * Reads a cell as a number or as a limit such as "<0.001". Software writes limits for very small p-values,
 * and laboratories for amounts that are too small to measure. Use this only where a value has its own mark in
 * the figure. A mean or a box needs exact values, so those charts use readNumber.
 */
export function readMeasurement(cell: unknown): Measurement | null {
  const number = readNumber(cell);
  if (number !== null) return { value: number, limit: null };
  const [, sign, rest] = (typeof cell === 'string' && LIMIT.exec(cell)) || [];
  const value = readNumber(rest);
  return value === null ? null : { value, limit: sign === '<' || sign === '≤' ? '<' : '>' };
}

export const isLimit = (cell: unknown): boolean => (readMeasurement(cell)?.limit ?? null) !== null;
