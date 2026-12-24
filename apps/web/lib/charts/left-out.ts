import { readLabel, readNumber, type Row } from './values';

/** Says how many rows are not in the figure, for example "2 patients without a time are left out". */
export function describeLeftOut(count: number, [one, many]: [string, string], missing: string): string {
  return count === 1 ? `1 ${one} without ${missing} is left out` : `${count} ${many} without ${missing} are left out`;
}

/**
 * Mentions values that cannot be drawn because their row has no group name. Merged cells in Excel often cause this.
 * The text is empty when there are none.
 */
export function describeUnnamedValues(data: Row[], valueKey: string, nameKeys: string[]): string {
  const unnamed = data.filter((row) => readNumber(row[valueKey]) !== null && nameKeys.some((key) => readLabel(row[key]) === null));
  return unnamed.length > 0 ? describeLeftOut(unnamed.length, ['value', 'values'], 'a group name') : '';
}
