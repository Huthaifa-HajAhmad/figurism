import { isLimit } from './limits';
import { readLabel, readNumber, type Row } from './values';

/** Says how many rows are not in the figure, for example "2 patients without a time are left out". */
export function describeLeftOut(count: number, [one, many]: [string, string], missing: string): string {
  return count === 1 ? `1 ${one} without ${missing} is left out` : `${count} ${many} without ${missing} are left out`;
}

/** Mentions rows that have no place in the figure, because a cell is empty or holds a text such as "NA". */
export function describeUnusableRows(count: number, columns: string[]): string {
  if (count === 0) return '';
  const names = columns.map((column) => `"${column}"`);
  const listed = names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}` : names[0];
  return describeLeftOut(count, ['row', 'rows'], `a usable value in ${listed}`);
}

/** Mentions limits such as "<0.001", with the first one as an example. The text is empty when all values are exact. */
export function describeLimits(rows: Row[], columns: string[], fate: 'drawn' | 'left out'): string {
  const limits = rows.flatMap((row) => columns.map((column) => row[column])).filter(isLimit);
  if (limits.length === 0) return '';
  const example = `"${String(limits[0]).trim()}"`;
  if (limits.length === 1) {
    return `1 value (${example}) ${fate === 'drawn' ? 'is drawn at its limit' : 'is left out: only its limit is known'}`;
  }
  return `${limits.length} values such as ${example} ${fate === 'drawn' ? 'are drawn at their limits' : 'are left out: only their limits are known'}`;
}

/**
 * The notes of a chart that calculates with its values, such as a mean or a box. Every row that is left out has one
 * reason: no usable value, only a limit, or no name. Merged cells in Excel often cause missing names.
 */
export function describeUnusedValues(data: Row[], columns: { values: string[]; names: string[] }, missingName = 'a group name'): string[] {
  const isExact = (row: Row) => columns.values.every((column) => readNumber(row[column]) !== null);
  const isReadable = (row: Row) => columns.values.every((column) => readNumber(row[column]) !== null || isLimit(row[column]));
  const unnamed = data.filter((row) => isExact(row) && columns.names.some((column) => readLabel(row[column]) === null)).length;
  const readable = data.filter(isReadable);
  return [
    unnamed > 0 ? describeLeftOut(unnamed, ['value', 'values'], missingName) : '',
    describeUnusableRows(data.length - readable.length, columns.values),
    describeLimits(readable, columns.values, 'left out'),
  ];
}
