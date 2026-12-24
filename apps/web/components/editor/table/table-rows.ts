import { QUIET_COLOR } from '@/components/charts/chart-frame';
import type { Row } from '@/lib/charts/values';

export type RowFilter = 'all' | 'coloured' | 'left-out';
/** The marks of the figure, each with its table row. */
export type RowMarks = Map<Row, Element>;

const isColoured = (mark?: Element) => mark !== undefined && mark.getAttribute('fill') !== QUIET_COLOR;

const FILTERS: Record<RowFilter, (mark?: Element) => boolean> = {
  all: () => true,
  coloured: isColoured,
  'left-out': (mark) => mark === undefined,
};

export function countRows(data: Row[], marks: RowMarks): Record<RowFilter, number> {
  const count = (filter: RowFilter) => data.filter((row) => FILTERS[filter](marks.get(row))).length;
  return { all: data.length, coloured: count('coloured'), 'left-out': count('left-out') };
}

/** The numbers of the rows that fit the filter and the search. */
export function filterRows(data: Row[], { marks, filter, search }: { marks: RowMarks; filter: RowFilter; search: string }): number[] {
  const text = search.trim().toLowerCase();
  return data.flatMap((row, index) => {
    const isFound = !text || Object.values(row).some((cell) => String(cell ?? '').toLowerCase().includes(text));
    return isFound && FILTERS[filter](marks.get(row)) ? [index] : [];
  });
}

/** Every row has this height in pixels, so the place of a row can be calculated. */
export const ROW_HEIGHT = 34;
const EXTRA_ROWS = 15;

/** The part of a long list that must be drawn: the visible rows, and some more above and below. */
export function findWindow({ scrollTop, height }: { scrollTop: number; height: number }, count: number) {
  return {
    // A filter can leave fewer rows than the place where the user was.
    first: Math.min(count, Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - EXTRA_ROWS)),
    last: Math.min(count, Math.ceil((scrollTop + height) / ROW_HEIGHT) + EXTRA_ROWS),
  };
}
