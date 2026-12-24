import { readNumber, type Row } from './values';

interface ExplainedVariance {
  /** The title of the axis, with the explained variance when the table holds it. */
  title: string;
  /** Why it is not shown, although the user chose a column. */
  note: string;
}

/** What the name of a column says about its numbers. */
const PERCENT = /%|percent|pct/i;
const SHARE = /ratio|proportion|fraction|share/i;

/**
 * The title of a PCA axis. The explained variance belongs to the whole axis, so its column repeats one number.
 * It is never calculated here, because the coordinates alone do not hold it.
 */
export function describeAxis(axis: string, data: Row[], column: string | undefined): ExplainedVariance {
  if (!column) return { title: axis, note: '' };
  const without = (reason: string) => ({ title: axis, note: `No explained variance: "${column}" ${reason}` });
  const values = [...new Set(data.map((row) => readNumber(row[column])).filter((value) => value !== null))];
  if (values.length === 0) return without('has no numbers');
  if (values.length > 1) return without('has different values');

  const [value] = values;
  const isShare = SHARE.test(column) && !PERCENT.test(column);
  const percent = isShare ? value * 100 : value;
  if (percent < 0 || percent > 100) return without('is not between 0 and 100%');
  // 0.45 can mean 45% or 0.45%. Without a word in the name, the figure repeats the number and claims neither.
  if (!isShare && value <= 1 && !PERCENT.test(column)) return { title: `${axis} (explained variance ${value})`, note: '' };
  return { title: `${axis} (${Number(percent.toPrecision(3))}% of variance)`, note: '' };
}
