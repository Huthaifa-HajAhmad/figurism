import type { TableOne } from './types';

/** What can make a person recognisable, although the table holds no names. */
export interface SmallCounts {
  /** Groups with fewer than 5 participants. */
  groups: string[];
  /** Rows with a cell about fewer than 5 participants, in a group that is larger. */
  counts: string[];
  /** Rows with the lowest and the highest value. Each of them belongs to one person. */
  ranges: string[];
}

export function findSmallCounts({ columns, rows }: TableOne): SmallCounts {
  const isSmallGroup = columns.map(({ count }) => count > 0 && count < 5);
  return {
    groups: columns.filter((_, i) => isSmallGroup[i]).map(({ name }) => name),
    // In a small group every cell is small, so the name of the group says enough.
    counts: rows.filter(({ cells }) => cells.some(({ isSmall }, i) => isSmall && !isSmallGroup[i])).map(({ fullName }) => fullName),
    ranges: rows.filter(({ hasRange }) => hasRange).map(({ fullName }) => fullName),
  };
}
