import readExcelFile, { type Cell, type DetailedSheet } from 'read-excel-file/universal-single-thread';
import type { ParsedData, ParseError } from './types';
import { inferColumnTypes } from './column-inference';
import { checkResults, listCells } from './xlsx-results';

const READ_ERRORS: Record<string, string> = {
  XLS_FILE_NOT_SUPPORTED:
    'This is an old (.xls) or password-protected Excel file. Open it in Excel and save it as .xlsx without a password.',
  NO_DATA: 'This Excel file has no data.',
};

/** A cell with its row and column in the file, both counted from 0. */
interface PlacedCell {
  row: number;
  column: number;
  cell: Cell | null;
}

/** Excel's name for a cell, for example "B7". */
function cellAddress({ row, column }: PlacedCell): string {
  let letters = '';
  for (let rest = column + 1; rest > 0; rest = Math.floor((rest - 1) / 26)) {
    letters = String.fromCharCode(65 + ((rest - 1) % 26)) + letters;
  }
  return `${letters}${row + 1}`;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;
/** Excel's day 0. A value below 1 is therefore a time of day without a date. */
const EXCEL_DAY_ZERO = Date.UTC(1899, 11, 31);
/** Excel wrongly counts a 29 February 1900. From this date on, its day numbers are therefore one too high. */
const AFTER_EXCEL_LEAP_DAY = Date.UTC(1900, 2, 1);
/** Excel's own number formats: 46 is [h]:mm:ss, 16 is "2-Sep" and 17 is "Sep-24". */
const DURATION_FORMAT = 46;
const SHORT_DATE_FORMATS = [16, 17];

function durationText(milliseconds: number): string {
  const seconds = Math.round(milliseconds / 1000);
  const parts = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  return parts.map((part) => String(part).padStart(2, '0')).join(':');
}

/** Dates become text like 2024-01-31, so that they look the same on every computer and in saved figures. */
function dateText(date: Date, cell: Cell): string {
  const extraDay = date.getTime() >= AFTER_EXCEL_LEAP_DAY ? MS_PER_DAY : 0;
  const sinceDayZero = date.getTime() - EXCEL_DAY_ZERO + extraDay;
  const isDuration = cell.formatId === DURATION_FORMAT || /\[h+\]/i.test(cell.format ?? '');
  if (isDuration || sinceDayZero < MS_PER_DAY) return durationText(sinceDayZero);
  const [day, time] = date.toISOString().split('T');
  return date.getTime() % MS_PER_DAY === 0 ? day : `${day} ${time.slice(0, 8)}`;
}

function cellValue(cell: Cell | null): string | number | boolean | null {
  if (!cell) return null;
  return cell.value instanceof Date ? dateText(cell.value, cell) : cell.value;
}

/**
 * Excel turns some names and ranges into dates while the user types, for example the gene SEPT2 or the range 1-2.
 * The original text is lost, so it cannot be restored here. Two signs show that it may have happened:
 * dates between other values, and dates that are shown without a year or without a day.
 */
function findSuspiciousDates(cells: PlacedCell[]): PlacedCell[] {
  const filled = cells.filter(({ cell }) => cell && cell.value !== null);
  const dates = filled.filter(({ cell }) => cell?.value instanceof Date);
  if (dates.length < filled.length) return dates;
  return dates.filter(({ cell }) => SHORT_DATE_FORMATS.includes(cell?.formatId ?? 0));
}

function checkDates(name: string, cells: PlacedCell[]): ParseError[] {
  const dates = findSuspiciousDates(cells);
  if (dates.length === 0) return [];
  const message =
    `Column "${name}": Excel stored ${listCells(dates.map(cellAddress))} as a date (${cellValue(dates[0].cell)}). ` +
    'Excel does this to some gene names and ranges. The values were not changed back. If they are wrong, correct them in the file.';
  return [{ row: -1, message }];
}

/** Gives every column its own name, because charts find their columns by name. */
function nameColumns(titles: (string | null)[]): { headers: string[]; parseErrors: ParseError[] } {
  const headers: string[] = [];
  const unnamed: string[] = [];
  const repeated: string[] = [];
  titles.forEach((title, index) => {
    const wanted = title ?? `Column_${index + 1}`;
    let name = wanted;
    for (let n = 2; headers.includes(name); n++) name = `${wanted}_${n}`;
    if (title === null) unnamed.push(name);
    else if (name !== wanted) repeated.push(name);
    headers.push(name);
  });
  const parseErrors: ParseError[] = [];
  if (unnamed.length > 0) {
    parseErrors.push({
      row: -1,
      message: `Some columns have no name in the first row. They are now called ${unnamed.join(', ')}. If the table starts lower, delete the rows above it.`,
    });
  }
  if (repeated.length > 0) {
    parseErrors.push({ row: -1, message: `Some column names are used more than once. The later ones are now called ${repeated.join(', ')}.` });
  }
  return { headers, parseErrors };
}

const isFilled = (cell: Cell | null | undefined) => Boolean(cell) && cell?.value !== null;

function readSheet({ sheet, cells }: DetailedSheet, fileName: string): ParsedData | null {
  const filledRows = cells.map((row, index) => ({ row, index })).filter(({ row }) => row.some(isFilled));
  // A sheet with only column names has nothing to draw either.
  if (filledRows.length < 2) return null;

  const [titleRow, ...dataRows] = filledRows;
  const width = filledRows.reduce((widest, { row }) => Math.max(widest, row.length), 0);
  const columns = Array.from({ length: width }, (_, column) => column).filter((column) =>
    filledRows.some(({ row }) => isFilled(row[column])),
  );
  const titles = columns.map((column) => {
    const value = cellValue(titleRow.row[column] ?? null);
    return value === null ? null : String(value);
  });
  const { headers, parseErrors } = nameColumns(titles);
  const rows = dataRows.map(({ row }) => columns.map((column) => cellValue(row[column] ?? null)));

  columns.forEach((column, position) => {
    const placed = dataRows.map(({ row, index }) => ({ row: index, column, cell: row[column] ?? null }));
    parseErrors.push(...checkDates(headers[position], placed));
  });
  return { headers, rows, rowCount: rows.length, columns: inferColumnTypes(headers, rows), fileName, sheetName: sheet, parseErrors };
}

/** Reads an Excel file (.xlsx) in the browser. The result has one table for each sheet that has rows below its column names. */
export async function readWorkbook(file: File): Promise<ParsedData[]> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const sheets = await readExcelFile(bytes, { detailed: true }).catch((error) => {
    throw new Error(READ_ERRORS[error.code] ?? 'This is not a readable Excel file. Open it in Excel and save it again as .xlsx.');
  });
  const tables = sheets.map((sheet) => readSheet(sheet, file.name)).filter((table) => table !== null);
  if (tables.length === 0) throw new Error(READ_ERRORS.NO_DATA);
  const problems = checkResults(bytes);
  return tables.map((table) => ({ ...table, parseErrors: [...problems, ...table.parseErrors] }));
}
