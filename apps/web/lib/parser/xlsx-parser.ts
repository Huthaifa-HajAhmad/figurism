import readExcelFile, { type Cell, type DetailedSheet } from 'read-excel-file/universal-single-thread';
import type { ParsedData, ParseError } from './types';
import { describeRenamed } from './column-names';
import { inferColumnTypes } from './column-inference';
import { inspectWorkbook, RefusedFileError, type SheetFacts } from './xlsx-facts';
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
/** Old files from a Mac count from another day, and without the wrong leap day. */
const DAY_ZERO_1904 = Date.UTC(1904, 0, 1);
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
function dateText(date: Date, cell: Cell, uses1904: boolean): string {
  const extraDay = date.getTime() >= AFTER_EXCEL_LEAP_DAY ? MS_PER_DAY : 0;
  const sinceDayZero = uses1904 ? date.getTime() - DAY_ZERO_1904 : date.getTime() - EXCEL_DAY_ZERO + extraDay;
  const isDuration = cell.formatId === DURATION_FORMAT || /\[h+\]/i.test(cell.format ?? '');
  if (isDuration || sinceDayZero < MS_PER_DAY) return durationText(sinceDayZero);
  const [day, time] = date.toISOString().split('T');
  return date.getTime() % MS_PER_DAY === 0 ? day : `${day} ${time.slice(0, 8)}`;
}

type ReadCell = (cell: Cell | null) => string | number | boolean | null;

const createCellReader = (uses1904: boolean): ReadCell => (cell) => {
  if (!cell) return null;
  return cell.value instanceof Date ? dateText(cell.value, cell, uses1904) : cell.value;
};

/** True for a date that Excel shows without a year or without a day, such as "2-Sep" or "Sep-24". */
function isShortDate({ cell }: PlacedCell): boolean {
  if (SHORT_DATE_FORMATS.includes(cell?.formatId ?? 0)) return true;
  // A format can hold a language in brackets, and fixed words in quotation marks.
  const format = (cell?.format ?? '').toLowerCase().replace(/\[[^\]]*\]|"[^"]*"/g, '');
  return /m/.test(format) && /d/.test(format) !== /y/.test(format);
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
  return dates.filter(isShortDate);
}

function checkDates(name: string, cells: PlacedCell[], cellValue: ReadCell): ParseError[] {
  return describeDates(`Column "${name}"`, findSuspiciousDates(cells), cellValue);
}

function describeDates(place: string, dates: PlacedCell[], cellValue: ReadCell): ParseError[] {
  if (dates.length === 0) return [];
  const message =
    `${place}: Excel stored ${listCells(dates.map(cellAddress))} as a date (${cellValue(dates[0].cell)}). ` +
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
  return { headers, parseErrors: [...parseErrors, ...describeRenamed(repeated)] };
}

/** Says what the user sees differently in Excel. */
function describeFacts({ isHidden, merges, hiddenRows, hiddenColumns }: SheetFacts): ParseError[] {
  const messages = [
    isHidden && 'This sheet is hidden in Excel.',
    merges.length > 0 &&
      `Merged cells: ${listCells(merges)}. Only the first cell of such a range has a value, so the others are read as empty, and charts leave them out. Unmerge the cells in Excel and fill in every row.`,
    hiddenRows.length > 0 &&
      `Hidden rows of the sheet are part of this table: ${listCells(hiddenRows)}. Delete them in Excel if they do not belong in the figure.`,
    hiddenColumns.length > 0 &&
      `Hidden columns of the sheet are part of this table: ${listCells(hiddenColumns)}. Check that the figure uses the columns you want.`,
  ];
  return messages.filter((message) => message !== false).map((message) => ({ row: -1, message }));
}

const isFilled = (cell: Cell | null | undefined) => Boolean(cell) && cell?.value !== null;

function readSheet({ sheet, cells }: DetailedSheet, fileName: string, cellValue: ReadCell): ParsedData | null {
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

  const titleCells = columns.map((column) => ({ row: titleRow.index, column, cell: titleRow.row[column] ?? null }));
  // Full dates are usual names for the columns of a study over time.
  parseErrors.push(...describeDates('Column names', titleCells.filter((title) => title.cell?.value instanceof Date && isShortDate(title)), cellValue));
  columns.forEach((column, position) => {
    const placed = dataRows.map(({ row, index }) => ({ row: index, column, cell: row[column] ?? null }));
    parseErrors.push(...checkDates(headers[position], placed, cellValue));
  });
  return { headers, rows, rowCount: rows.length, columns: inferColumnTypes(headers, rows), fileName, sheetName: sheet, parseErrors };
}

/** Every .xlsx file is a ZIP archive, and those start with "PK". The reader itself explains other files. */
const isZip = (bytes: Uint8Array) => bytes[0] === 0x50 && bytes[1] === 0x4b;

async function openWorkbook(bytes: Uint8Array) {
  const facts = isZip(bytes) ? inspectWorkbook(bytes) : undefined;
  return { facts, sheets: await readExcelFile(bytes, { detailed: true }) };
}

/**
 * Reads an Excel file (.xlsx) in the browser. The result has one table for each sheet that has rows below
 * its column names. Hidden sheets come last.
 */
export async function readWorkbook(file: File): Promise<ParsedData[]> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const { facts, sheets } = await openWorkbook(bytes).catch((error) => {
    if (error instanceof RefusedFileError) throw error;
    throw new Error(READ_ERRORS[error.code] ?? 'This is not a readable Excel file. Open it in Excel and save it again as .xlsx.');
  });
  const cellValue = createCellReader(facts?.uses1904 ?? false);
  const factsOf = ({ sheetName = '' }: ParsedData) => facts?.sheets.get(sheetName) ?? { isHidden: false, merges: [], hiddenRows: [], hiddenColumns: [] };
  const tables = sheets
    .map((sheet) => readSheet(sheet, file.name, cellValue))
    .filter((table) => table !== null)
    .sort((a, b) => Number(factsOf(a).isHidden) - Number(factsOf(b).isHidden));
  if (tables.length === 0) throw new Error(READ_ERRORS.NO_DATA);
  const problems = checkResults(bytes);
  return tables.map((table) => ({ ...table, parseErrors: [...describeFacts(factsOf(table)), ...problems, ...table.parseErrors] }));
}
