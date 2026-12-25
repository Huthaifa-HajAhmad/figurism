export type DecimalSign = '.' | ',';

const OTHER_SIGN: Record<DecimalSign, DecimalSign> = { '.': ',', ',': '.' };
/** A limit such as "<0,001" is no exact number, but its decimal sign is read in the same way. */
const LIMIT = '([<>≤≥]=?\\s*)?';

/** Numbers without a sign between the thousands, such as -3.14, .5 or 1e-5. There is always a digit: a single "." means "no value". */
const plainNumber = (decimal: DecimalSign) =>
  new RegExp(`^${LIMIT}([-+]?(?=[${decimal}]?\\d)\\d*)(?:[${decimal}](\\d*))?([eE][-+]?\\d+)?$`);
/** Numbers with a sign between the thousands, such as 1,234.5. The first group never starts with a zero. */
const groupedNumber = (decimal: DecimalSign) =>
  new RegExp(`^${LIMIT}(-?[1-9]\\d{0,2}(?:[${OTHER_SIGN[decimal]}]\\d{3})+)(?:[${decimal}](\\d+))?$`);

const PLAIN = { '.': plainNumber('.'), ',': plainNumber(',') };
const GROUPED = { '.': groupedNumber('.'), ',': groupedNumber(',') };

const DATE_WITH_TIME = /^\d{4}-[01]\d-[0-3]\dT[0-2]\d:[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:[+-][0-2]\d:[0-5]\d|Z)$/;
/** JavaScript reads 31 February as 2 March. Such a date must stay as it is in the file. */
function isRealDate(text: string): boolean {
  const [year, month, day] = text.slice(0, 10).split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day <= daysInMonth && !Number.isNaN(Date.parse(text));
}
const TRUE_OR_FALSE = new Map([['true', true], ['TRUE', true], ['false', false], ['FALSE', false]]);

type Cell = string | undefined;

/** A number never starts with a needless zero, so "007" is an identifier and "03.2020" is a month. Then the whole column holds such texts. */
export const holdsIdentifiers = (cells: unknown[]) =>
  cells.some((cell) => typeof cell === 'string' && /^\s*0\d+(?:\.(?:19|20)\d\d)?\s*$/.test(cell));

/** True for 3,14 when the comma is the decimal sign. 1,234 is not clear, because the comma can also separate thousands. */
function usesClearly(cell: Cell, decimal: DecimalSign): boolean {
  if (!cell?.includes(decimal)) return false;
  const text = cell.trim();
  const fraction = (PLAIN[decimal].exec(text) ?? GROUPED[decimal].exec(text))?.[3];
  return Boolean(fraction) && !GROUPED[OTHER_SIGN[decimal]].test(text);
}

/** Finds the decimal sign of a table. It is the comma only when some numbers clearly have one and none has a point. */
export function findDecimalSign(columns: Cell[][]): DecimalSign {
  const isUsed = (decimal: DecimalSign) => columns.some((cells) => !holdsIdentifiers(cells) && cells.some((cell) => usesClearly(cell, decimal)));
  return isUsed(',') && !isUsed('.') ? ',' : '.';
}

/**
 * For each column, a number such as 1.234 that was read as a decimal number, although its point can separate thousands.
 * There is none when another number of the table shows what a point means. Files with semicolons usually come from a country
 * that writes thousands in this way. In other files, the column must also have whole numbers below 1000.
 */
export function findPossibleThousands(columns: Cell[][], hasSemicolons: boolean): (string | undefined)[] {
  const read = columns.map((cells) => (holdsIdentifiers(cells) ? [] : cells));
  if (read.some((cells) => cells.some((cell) => usesClearly(cell, '.')))) return columns.map(() => undefined);
  return read.map((cells) =>
    hasSemicolons || cells.some((cell) => /^\s*-?\d{1,3}\s*$/.test(cell ?? '')) ? cells.find((cell) => GROUPED[','].test(cell?.trim() ?? '') && PLAIN['.'].test(cell!.trim()))?.replace(/^[<>≤≥=\s]+/, '').trim() : undefined);
}

/** Writes a number the way that JavaScript reads it. Gives null for other texts. */
function toPointNumber(text: string, decimal: DecimalSign, areGroupsClear: boolean): string | null {
  const parts = PLAIN[decimal].exec(text) ?? (areGroupsClear ? GROUPED[decimal].exec(text) : null);
  if (!parts) return null;
  const [, limit = '', whole, fraction, exponent = ''] = parts;
  if (whole.startsWith('+') && !fraction) return null; // A phone number.
  return `${limit}${whole.replace(/[.,]/g, '')}${fraction ? `.${fraction}` : ''}${exponent}`;
}

function readCell(cell: string, decimal: DecimalSign, areGroupsClear: boolean): unknown {
  if (cell === '') return null;
  const truth = TRUE_OR_FALSE.get(cell);
  if (truth !== undefined) return truth;
  if (DATE_WITH_TIME.test(cell)) return isRealDate(cell) ? new Date(cell) : cell;
  const text = toPointNumber(cell.trim(), decimal, areGroupsClear);
  if (text === null) return cell;
  const number = Number(text);
  if (Number.isNaN(number)) return text; // A limit such as "<0.001".
  if (!Number.isFinite(number)) return cell; // Too large for a computer, such as 1e400.
  // Computers store whole numbers exactly only up to a limit. A longer identifier would lose its last digits.
  return /^-?\d+(\.0*)?$/.test(text) && !Number.isSafeInteger(number) ? cell : number;
}

/**
 * Turns the texts of one column into numbers, dates and true or false. A column with identifiers stays text.
 * Signs between thousands count only when the user chose the decimal sign or another cell of the column makes it clear.
 */
export function readColumn(cells: Cell[], decimal: DecimalSign, isChosen: boolean): unknown[] {
  if (holdsIdentifiers(cells)) return cells.map((cell) => (cell === '' ? null : cell));
  const areGroupsClear = isChosen || cells.some((cell) => usesClearly(cell, decimal));
  return cells.map((cell) => (cell === undefined ? undefined : readCell(cell, decimal, areGroupsClear)));
}

/** Too large for a computer, such as 1e400. The decimal sign makes no difference. */
const isTooLarge = (text: string) => Math.abs(Number(text.replace(',', '.'))) === Infinity;

/** True for a text that is a number with one of the two decimal signs. Limits stay text in any case. */
const isUnreadNumber = (value: unknown): value is string =>
  typeof value === 'string' && /^\s*-?\d/.test(value) && !isTooLarge(value) &&
  [PLAIN['.'], PLAIN[','], GROUPED['.'], GROUPED[',']].some((pattern) => pattern.test(value.trim()));

/** In a column of numbers, the first one that stayed text because its decimal sign is not clear. */
export function findUnreadNumber(values: unknown[]): string | undefined {
  if (holdsIdentifiers(values)) return undefined;
  const filled = values.filter((value) => value !== null && value !== undefined);
  // Without a point or comma, the text is a very long whole number, for example an identifier.
  const unread = filled.filter((value): value is string => isUnreadNumber(value) && /[.,]/.test(value));
  const numbers = filled.filter((value) => typeof value === 'number');
  return numbers.length + unread.length > filled.length / 2 ? unread[0]?.trim() : undefined;
}
