import Papa from 'papaparse';
import type { ParsedData, ParseOptions, ParseError, ReadingChoice } from './types';
import { findDecimalSign, findUnreadNumber, readColumn } from './cell-values';
import { inferColumnTypes } from './column-inference';
import { parsePproData } from './ppro-parser';
import { findEncoding, readBytes } from './text-encoding';

const LARGE_FILE_BYTES = 10 * 1024 * 1024;
const LARGE_FILE_ROWS = 10_000;
/** The browser loads at most this much of a file. */
const MOST_BYTES = 100 * 1024 * 1024;

const PED_HEADERS = ['familyId', 'individualId', 'paternalId', 'maternalId', 'sex', 'affected'];
const PED_SEX: Record<string, string> = { '1': 'male', '2': 'female' };
const PED_AFFECTED: Record<string, boolean> = { '1': false, '2': true };

/**
 * Reads a PLINK pedigree file. It has no header row, and its first six columns are always the same:
 * family, person, father, mother, sex (1 = male, 2 = female) and phenotype (1 = healthy, 2 = affected).
 * "0" means that a parent is not in the file. Genotype columns after these six are ignored.
 */
function parsePedText(text: string, fileName: string): ParsedData {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '' && !line.startsWith('#'));
  const parseErrors: ParseError[] = [];
  const rows = lines.map((line, row): unknown[] => {
    const cells = line.trim().split(/\s+/);
    if (cells.length < 6) parseErrors.push({ row, message: `Expected 6 columns but found ${cells.length}` });
    const [family, person, father, mother, sex, phenotype] = cells;
    return [
      family,
      person,
      father === '0' ? '' : father,
      mother === '0' ? '' : mother,
      PED_SEX[sex] ?? 'unknown',
      PED_AFFECTED[phenotype] ?? null,
    ];
  });
  return {
    headers: PED_HEADERS,
    rows,
    rowCount: rows.length,
    columns: inferColumnTypes(PED_HEADERS, rows),
    fileName,
    parseErrors,
  };
}

/** Says which columns look like numbers but stayed text, because 1,234 can be a decimal number or a thousand. */
function describeUnreadNumbers(headers: string[], columns: unknown[][]): string[] {
  return headers.flatMap((header, i) => {
    const example = findUnreadNumber(columns[i]);
    return example
      ? [`Column "${header}": numbers such as ${example} stay text, because it is not clear if this file uses a point or a comma as the decimal sign. Choose the decimal sign to read them.`]
      : [];
  });
}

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
    parseErrors: errors.map(({ row, message }) => ({ row: row ?? -1, message })),
    reading: {
      source, decimal, encoding,
      chosen: { decimal: options.decimal, encoding: options.encoding },
      hints: options.decimal ? [] : describeUnreadNumbers(headers, columns),
    },
  };
  return { parsed, isShortened: meta.truncated };
}

/** Reads a text file. Of a very large file, only the first part is read, so that the browser stays fast. */
async function parseTextFile(file: File, options: ParseOptions): Promise<ParsedData> {
  const isLarge = file.size > LARGE_FILE_BYTES && !options.maxRows;
  const isCut = file.size > MOST_BYTES;
  const bytes = await readBytes(file, MOST_BYTES);
  const encoding = options.encoding ?? findEncoding(bytes, isCut);
  const text = new TextDecoder(encoding).decode(bytes);
  // The last line of a cut file is not complete.
  const lines = isCut ? text.slice(0, Math.max(text.lastIndexOf('\n'), text.lastIndexOf('\r'), 0)) : text;

  const { parsed, isShortened } = parseTable(lines, file, isLarge ? { ...options, maxRows: LARGE_FILE_ROWS } : options, encoding);
  const hasMoreRows = isLarge && (isShortened || isCut);
  if (hasMoreRows) {
    parsed.parseErrors.unshift({
      row: -1,
      message: `The file is larger than 10 MB. Only the first ${parsed.rowCount.toLocaleString('en-US')} rows were read.`,
    });
  }
  return { ...parsed, fileName: file.name, isCut: hasMoreRows };
}

/**
 * Parse a File object (useful for large files in the browser)
 * @param file The File object from an input element
 * @param options Parsing options
 */
export async function parseFile(file: File, options: ParseOptions = {}): Promise<ParsedData> {
  // Check if file is a Pedigree PRO (.ppro) or JSON file
  if (file.name.match(/\.(ppro|json)$/i)) {
    try {
      const text = await file.text();
      const pproResult = parsePproData(text);
      if (pproResult.isPpro) {
        const columns = inferColumnTypes(pproResult.headers, pproResult.rows);
        return {
          headers: pproResult.headers,
          rows: pproResult.rows,
          rowCount: pproResult.rows.length,
          columns,
          fileName: file.name,
          parseErrors: [],
          canvasData: pproResult.canvasData,
        };
      }
    } catch {
      // Fall back to CSV parser if JSON parsing fails
    }
  }

  if (/\.(ped|fam)$/i.test(file.name)) {
    return parsePedText(await file.text(), file.name);
  }

  return parseTextFile(file, options);
}

/**
 * Parse pasted text directly
 * @param text The string text to parse
 * @param options Parsing options
 */
export function parseText(text: string, options: ParseOptions = {}): ParsedData {
  if (text.trim().startsWith('{')) {
    try {
      const pproResult = parsePproData(text);
      if (pproResult.isPpro) {
        const columns = inferColumnTypes(pproResult.headers, pproResult.rows);
        return {
          headers: pproResult.headers,
          rows: pproResult.rows,
          rowCount: pproResult.rows.length,
          columns,
          parseErrors: [],
          canvasData: pproResult.canvasData,
        };
      }
    } catch {
      // Fall back to Papa parse
    }
  }

  return parseTable(text, text, options).parsed;
}

/** Reads a table again, for example with another decimal sign. */
export async function readSource(source: File | string, choice: ReadingChoice): Promise<ParsedData> {
  return typeof source === 'string' ? parseText(source, choice) : parseFile(source, choice);
}
