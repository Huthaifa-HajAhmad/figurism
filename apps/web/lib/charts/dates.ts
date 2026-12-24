const DAY_AND_MONTH = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(.*)$/;

/**
 * A date without a clock time means midnight on this computer. JavaScript does the same for most formats, but reads
 * "2024-01-31" in the time zone of London (UTC), and an axis in America would show it as the day before.
 */
const toTime = (text: string) => {
  const time = Date.parse(/^\d{4}(-\d{2}){0,2}$/.test(text) ? `${text}T00:00` : text);
  return Number.isNaN(time) ? null : time;
};

/**
 * Returns the function that reads the dates of one column. "05/01/2024" is 5 January in Europe and 1 May in
 * the USA, so the order comes from a date that allows only one reading, such as "20/01/2024".
 * null means that the column does not show which order it uses.
 */
export function createDateReader(values: unknown[]): ((value: unknown) => number | null) | null {
  const pairs = values.map((value) => DAY_AND_MONTH.exec(String(value).trim())).filter((match) => match !== null);
  const isDayFirst = pairs.some(([, first]) => Number(first) > 12);
  const isMonthFirst = pairs.some(([, , second]) => Number(second) > 12);
  if (pairs.length > 0 && isDayFirst === isMonthFirst) return null;

  return (value) => {
    if (value instanceof Date) return value.getTime();
    const text = String(value).trim();
    const match = DAY_AND_MONTH.exec(text);
    if (!match) return toTime(text);
    const [, first, second, year, clock] = match;
    const [day, month] = isDayFirst ? [first, second] : [second, first];
    return toTime(`${month}/${day}/${year}${clock}`);
  };
}
