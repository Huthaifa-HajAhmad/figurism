import Papa from 'papaparse';
import type { ParsedData, ParseOptions, ReadingChoice } from './types';
import { findDecimalSign, findPossibleThousands, findUnreadNumber, readColumn } from './cell-values';
import { inferColumnTypes } from './column-inference';
import { describeRenamed } from './column-names';
import { parsePedText } from './ped-parser';
import { parsePproData } from './ppro-parser';
import { findEncoding, readBytes } from './text-encoding';

const LARGE_FILE_BYTES = 10 * 1024 * 1024;
const LARGE_FILE_ROWS = 10_000;
/** The browser loads at most this much of a file. */
const MOST_BYTES = 100 * 1024 * 1024;

/** Says which columns look like numbers but stayed text, because 1,234 can be a decimal number or a thousand. */
function describeUnreadNumbers(headers: string[], columns: unknown[][]): string[] {
  return headers.flatMap((header, i) => {
    const example = findUnreadNumber(columns[i]);
    return example
      ? [`Column "${header}": numbers such as ${example} stay text, because it is not clear if this file uses a point or a comma as the decimal sign. Choose the decimal sign to read them.`]
      : [];
  });
}

/** Asks about numbers that can be 1,000 times too small now. */
const describePossibleThousands = (headers: string[], examples: (string | undefined)[]) => headers.flatMap((header, i) => (examples[i]
  ? [`Column "${header}": ${examples[i]} was read as a decimal number, about ${Math.round(Number(examples[i]))}. If it means ${examples[i].replaceAll('.', ',')} (a point between the thousands), choose the comma as the decimal sign. Otherwise choose the point.`]
  : []));

/** Reads a table with columns that are separated by commas, tabs or semicolons. */
function parseTable(text: string, source: File | string, options: ParseOptions, encoding?: string) {
  const { data, errors, meta } = Papa.parse<Record<string, string | undefined>>(text, {
    delimiter: options.delimiter ?? '', // found automatically
    header: options.hasHeader !== false,
    skipEmptyLines: true,
    preview: options.maxRows ?? 0,
  });
  // Without a header row, a line is a list, and the keys are the positions in it.
  const keys = meta.fields ?? Object.keys(data[0] ?? []);
  const texts = keys.map((key) => data.map((line) => line[key]));
  const decimal = options.decimal ?? findDecimalSign(texts);
  const columns = texts.map((cells) => readColumn(cells, decimal, options.decimal !== undefined));

  const headers = meta.fields ?? keys.map((_, i) => `Column_${i + 1}`);
  const rows = data.map((_, row) => columns.map((cells) => cells[row]));
  const parsed: ParsedData = {
    headers,
    rows,
    rowCount: rows.length,
    columns: inferColumnTypes(headers, rows),
    parseErrors: [...describeRenamed(Object.keys(meta.renamedHeaders ?? {})), ...errors.map(({ row, message }) => ({ row: row ?? -1, message }))],
    reading: {
      source, decimal, encoding,
      chosen: { decimal: options.decimal, encoding: options.encoding },
      hints: options.decimal ? [] : [
        ...describeUnreadNumbers(headers, columns),
        ...(decimal === '.' ? describePossibleThousands(headers, findPossibleThousands(texts, meta.delimiter === ';')) : []),
      ],
    },
  };
  return { parsed, isShortened: meta.truncated };
}

interface FileText {
  text: string;
  encoding: string;
  /** True when the file is larger than the limit, so that its end is missing. */
  isCut: boolean;
}

async function readText(file: File, chosenEncoding?: string): Promise<FileText> {
  const isCut = file.size > MOST_BYTES;
  const bytes = await readBytes(file, MOST_BYTES);
  const encoding = chosenEncoding ?? findEncoding(bytes, isCut);
  const text = new TextDecoder(encoding).decode(bytes);
  // The last line of a cut file is not complete.
  return { text: isCut ? text.slice(0, Math.max(text.lastIndexOf('\n'), text.lastIndexOf('\r'), 0)) : text, encoding, isCut };
}

/** Marks a table that has only the first rows of its file. */
function markAsCut(table: ParsedData, limit: string): ParsedData {
  const message = `The file is larger than ${limit}. Only the first ${table.rowCount.toLocaleString('en-US')} rows were read.`;
  return { ...table, isCut: true, parseErrors: [{ row: -1, message }, ...table.parseErrors] };
}

/** Reads a text file. Of a very large file, only the first part is read, so that the browser stays fast. */
async function parseTextFile(file: File, options: ParseOptions): Promise<ParsedData> {
  const isLarge = file.size > LARGE_FILE_BYTES && !options.maxRows;
  const { text, encoding, isCut } = await readText(file, options.encoding);
  const { parsed, isShortened } = parseTable(text, file, isLarge ? { ...options, maxRows: LARGE_FILE_ROWS } : options, encoding);
  const table = { ...parsed, fileName: file.name, isCut: false };
  return isLarge && (isShortened || isCut) ? markAsCut(table, '10 MB') : table;
}

async function parsePedFile(file: File): Promise<ParsedData> {
  const { text, isCut } = await readText(file);
  const table = parsePedText(text, file.name);
  return isCut ? markAsCut(table, '100 MB') : table;
}

/** Reads a family tree of the program Pedigree PRO. Gives null for any other text. */
function readFamilyTree(text: string, fileName?: string): ParsedData | null {
  const { isPpro, headers, rows, canvasData } = parsePproData(text);
  if (!isPpro) return null;
  return { headers, rows, rowCount: rows.length, columns: inferColumnTypes(headers, rows), fileName, parseErrors: [], canvasData };
}

/** True for a text in the JSON format, which begins with a bracket. */
const isJson = (text: string) => /^\s*[[{]/.test(text);

/**
 * Parse a File object (useful for large files in the browser)
 * @param file The File object from an input element
 * @param options Parsing options
 */
export async function parseFile(file: File, options: ParseOptions = {}): Promise<ParsedData> {
  if (/\.(ppro|json)$/i.test(file.name)) {
    const { text } = await readText(file);
    const tree = readFamilyTree(text, file.name);
    if (tree) return tree;
    if (isJson(text)) throw new Error('This file holds no family tree of Pedigree PRO, and other JSON files cannot be read. Save the table as a CSV or Excel file.');
  }
  if (/\.(ped|fam)$/i.test(file.name)) return parsePedFile(file);
  return parseTextFile(file, options);
}

/**
 * Parse pasted text directly
 * @param text The string text to parse
 * @param options Parsing options
 */
export function parseText(text: string, options: ParseOptions = {}): ParsedData {
  return (isJson(text) && readFamilyTree(text)) || parseTable(text, text, options).parsed;
}

/** Reads a table again, for example with another decimal sign. */
export async function readSource(source: File | string, choice: ReadingChoice): Promise<ParsedData> {
  return typeof source === 'string' ? parseText(source, choice) : parseFile(source, choice);
}
