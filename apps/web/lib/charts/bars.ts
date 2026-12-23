import { group, mean } from 'd3';
import { meanWithError, type ErrorKind } from './statistics';
import { readLabel, readNumber, type Row } from './values';

export interface Bar {
  category: string;
  /** Empty when the chart has no group column. */
  group: string;
  mean: number;
  n: number;
  error: number | null;
}

interface BarColumns {
  x: string;
  y: string;
  group?: string;
}

/** One bar for each category, or for each category and group. Rows without a value or a name are left out. */
export function readBars(data: Row[], columns: BarColumns, errorKind?: ErrorKind): Bar[] {
  const points = data.flatMap((row) => {
    const category = readLabel(row[columns.x]);
    const groupName = columns.group ? readLabel(row[columns.group]) : '';
    const value = readNumber(row[columns.y]);
    return category === null || groupName === null || value === null ? [] : [{ category, group: groupName, value }];
  });
  return [...group(points, (point) => point.category, (point) => point.group)].flatMap(([category, groups]) =>
    [...groups].map(([groupName, list]) => {
      const values = list.map((point) => point.value);
      const summary = errorKind ? meanWithError(values, errorKind) : { mean: mean(values)!, n: values.length, error: null };
      return { category, group: groupName, ...summary };
    })
  );
}

/** The name of one bar. Brackets use it to connect two bars of the same category. */
export const barName = (category: string, groupName: string) => (groupName ? `${category} (${groupName})` : category);

const ERROR_NOTES: Record<ErrorKind, string> = { sd: 'Mean ± SD', sem: 'Mean ± SEM', ci95: 'Mean with 95% CI' };

/** Error bars say nothing without their kind and the number of values, so the figure always states both. */
export function describeErrors(bars: Bar[], errorKind: ErrorKind): { text: string; showN: boolean } {
  if (bars.every((bar) => bar.n === 1)) return { text: 'No error bars: every bar has one value', showN: false };
  const showN = bars.some((bar) => bar.n !== bars[0].n);
  return { text: `${ERROR_NOTES[errorKind]}, ${showN ? 'n above each bar' : `n = ${bars[0].n} per bar`}`, showN };
}
