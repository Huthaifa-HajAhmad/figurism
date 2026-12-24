import { group, mean, sum } from 'd3';
import { meanWithError, type ErrorKind } from './statistics';
import { readLabel, readNumber, type Row } from './values';

export interface Bar {
  category: string;
  /** Empty when the chart has no group column. */
  group: string;
  mean: number;
  /** The single values behind the mean. */
  values: number[];
  n: number;
  error: number | null;
}

interface BarColumns {
  x: string;
  y: string;
  group?: string;
  /** A column with the error of each value. The table then holds means, so nothing is calculated. */
  error?: string;
}

/** One bar for each category, or for each category and group. Rows without a value or a name are left out. */
export function readBars(data: Row[], columns: BarColumns, errorKind?: ErrorKind): Bar[] {
  const points = data.flatMap((row) => {
    const category = readLabel(row[columns.x]);
    const groupName = columns.group ? readLabel(row[columns.group]) : '';
    const value = readNumber(row[columns.y]);
    return category === null || groupName === null || value === null ? [] : [{ category, group: groupName, value, error: columns.error ? readNumber(row[columns.error]) : null }];
  });
  const byBar = [...group(points, (point) => point.category, (point) => point.group)];
  const hasOneRowEach = sum(byBar, ([, groups]) => groups.size) === points.length;
  return byBar.flatMap(([category, groups]) =>
    [...groups].map(([groupName, list]) => {
      const values = list.map((point) => point.value);
      if (columns.error) {
        // The errors of several rows cannot be combined into the error of their mean. A negative error does not exist.
        const [{ error }] = list;
        return { category, group: groupName, values, mean: mean(values)!, n: values.length, error: hasOneRowEach && error !== null && error >= 0 ? error : null };
      }
      const summary = errorKind ? meanWithError(values, errorKind) : { mean: mean(values)!, n: values.length, error: null };
      return { category, group: groupName, values, ...summary };
    })
  );
}

/** The name of one bar. Brackets use it to connect two bars of the same category. */
export const barName = (category: string, groupName: string) => (groupName ? `${category} (${groupName})` : category);

const ERROR_NOTES: Record<ErrorKind, string> = { sd: 'Mean ± SD', sem: 'Mean ± SEM', ci95: 'Mean with 95% CI' };

const COLUMN_ERROR_NOTES: Record<ErrorKind, string> = { sd: 'Value ± SD', sem: 'Value ± SEM', ci95: 'Value with 95% CI' };

/** Says where the errors come from. What they mean is only known when the user says it, so the column is always named. */
export function describeColumnErrors(bars: Bar[], column: string, meaning?: ErrorKind): string {
  if (bars.some((bar) => bar.n > 1)) return `No error bars: with errors from "${column}", each bar needs exactly one row`;
  const missing = bars.filter((bar) => bar.error === null).length;
  if (missing === bars.length) return `No error bars: "${column}" has no usable numbers`;
  const text = meaning ? `${COLUMN_ERROR_NOTES[meaning]}, from "${column}"` : `Value ± "${column}"`;
  return missing > 0 ? `${text}, ${missing} ${missing === 1 ? 'bar' : 'bars'} without an error` : text;
}

/** Error bars say nothing without their kind and the number of values, so the figure always states both. */
export function describeErrors(bars: Bar[], errorKind: ErrorKind): { text: string; showN: boolean } {
  if (bars.every((bar) => bar.n === 1)) return { text: 'No error bars: every bar has one value', showN: false };
  const showN = bars.some((bar) => bar.n !== bars[0].n);
  return { text: `${ERROR_NOTES[errorKind]}, ${showN ? 'n above each bar' : `n = ${bars[0].n} per bar`}`, showN };
}
