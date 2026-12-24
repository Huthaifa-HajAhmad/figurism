export const REDACTED = 'REDACTED';

/** Older dates of birth are typing errors. They must not become an age in a figure. */
const OLDEST_AGE = 120;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

type Order = 'day-first' | 'month-first';
interface CalendarDay {
  year: string;
  month: number;
  day: number;
}

/** The parts of a date such as 05/01/1980, in which the day or the month can come first. */
const NUMBERS_ONLY = /^(\d{1,2})([-/.])(\d{1,2})\2(\d{4}|\d{2})$/;

/** Dates in which the order is clear: the year first, or the month as a word. */
function readClearDate(text: string): CalendarDay | null {
  const yearFirst = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ].*)?$/);
  if (yearFirst) return { year: yearFirst[1], month: Number(yearFirst[2]), day: Number(yearFirst[3]) };
  const dayFirst = text.match(/^(\d{1,2})[-. ]+([a-z]{3})[a-z]*[-., ]+(\d{4})$/i);
  const monthFirst = text.match(/^([a-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})$/i);
  const [day, month, year] = dayFirst ? dayFirst.slice(1) : monthFirst ? [monthFirst[2], monthFirst[1], monthFirst[3]] : [];
  return year ? { year, month: MONTHS.indexOf(month.toLowerCase()) + 1, day: Number(day) } : null;
}

/** All dates that a text can mean. */
function readDates(text: string, columnOrder: Order | null): CalendarDay[] {
  const clear = readClearDate(text);
  if (clear) return [clear];
  const parts = text.match(NUMBERS_ONLY);
  if (!parts) return [];
  const [first, second] = [Number(parts[1]), Number(parts[3])];
  const order = columnOrder ?? (parts[2] === '.' ? 'day-first' : null);
  return [
    ...(order === 'month-first' ? [] : [{ year: parts[4], month: second, day: first }]),
    ...(order === 'day-first' ? [] : [{ year: parts[4], month: first, day: second }]),
  ];
}

/** The order that all dates of a column share. A number above 12 can only be a day. */
function findOrder(texts: string[]): Order | null {
  const parts = texts.flatMap((text) => (text.match(NUMBERS_ONLY) ? [text.match(NUMBERS_ONLY)!] : []));
  const isDayFirst = parts.some(([, first]) => Number(first) > 12);
  const isMonthFirst = parts.some(([, , , second]) => Number(second) > 12);
  if (isDayFirst === isMonthFirst) return null;
  return isDayFirst ? 'day-first' : 'month-first';
}

/** The possible ages for one date. A date that does not exist, such as 31 February, has none. */
function possibleAges({ year, month, day }: CalendarDay, today: Date): number[] {
  const years = year.length === 2 ? [1900 + Number(year), 2000 + Number(year)] : [Number(year)];
  return years.flatMap((fullYear) => {
    const birthday = new Date(fullYear, month - 1, day);
    const exists = birthday.getMonth() === month - 1 && birthday.getDate() === day;
    const isBeforeBirthday = today.getMonth() < month - 1 || (today.getMonth() === month - 1 && today.getDate() < day);
    const age = today.getFullYear() - fullYear - (isBeforeBirthday ? 1 : 0);
    return exists && age >= 0 && age <= OLDEST_AGE ? [age] : [];
  });
}

/**
 * The age today for each date of birth in a column. A date with several possible ages gives no age,
 * because a wrong number would look like real data.
 */
export function agesToday(texts: string[], today = new Date()): (number | typeof REDACTED)[] {
  const order = findOrder(texts);
  return texts.map((text) => {
    const ages = new Set(readDates(text, order).flatMap((date) => possibleAges(date, today)));
    return ages.size === 1 ? [...ages][0] : REDACTED;
  });
}
