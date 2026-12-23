import Papa from 'papaparse';
import type { ParsedData, ParseOptions, ParseError } from './types';
import { inferColumnTypes } from './column-inference';
import { parsePproData } from './ppro-parser';

const LARGE_FILE_BYTES = 10 * 1024 * 1024;
const LARGE_FILE_ROWS = 10_000;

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

/**
 * Common configuration for Papa Parse
 */
function getPapaConfig(options?: ParseOptions) {
  return {
    delimiter: options?.delimiter || '', // auto-detect
    header: options?.hasHeader !== false,
    dynamicTyping: true,
    skipEmptyLines: true,
    preview: options?.maxRows || 0,
    worker: false, // For simpler synchronous/Promise-based API in browser
  };
}

/**
 * Transforms Papa Parse results into our ParsedData format
 */
function transformResult(
  results: Papa.ParseResult<unknown>,
  options?: ParseOptions,
  fileName?: string
): ParsedData {
  let headers: string[] = [];
  let rows: unknown[][] = [];
  const parseErrors: ParseError[] = results.errors.map(err => ({
    row: err.row ?? -1,
    message: err.message,
  }));

  const hasHeader = options?.hasHeader !== false;

  if (hasHeader) {
    if (results.meta.fields) {
      headers = results.meta.fields;
      // When header is true, results.data is array of objects. We need to convert back to array of arrays.
      rows = (results.data as Record<string, unknown>[]).map(row => {
        return headers.map(header => row[header]);
      });
    } else {
      // Fallback if fields are missing for some reason
      headers = [];
      rows = [];
    }
  } else {
    // If no header, results.data is array of arrays
    rows = results.data as unknown[][];
    if (rows.length > 0) {
      headers = rows[0].map((_, i) => `Column_${i + 1}`);
    }
  }

  const columns = inferColumnTypes(headers, rows);

  return {
    headers,
    rows,
    rowCount: rows.length,
    columns,
    fileName,
    parseErrors,
  };
}

/**
 * Parse a File object (useful for large files in the browser)
 * @param file The File object from an input element
 * @param options Parsing options
 */
export async function parseFile(file: File, options?: ParseOptions): Promise<ParsedData> {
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

  return new Promise((resolve, reject) => {
    const isShortened = file.size > LARGE_FILE_BYTES && !options?.maxRows;
    const parseOptions = isShortened ? { ...options, maxRows: LARGE_FILE_ROWS } : options;

    const config = getPapaConfig(parseOptions);

    Papa.parse(file, {
      ...config,
      encoding: options?.encoding || 'utf-8',
      complete: (results) => {
        const parsed = transformResult(results, parseOptions, file.name);
        if (isShortened) {
          parsed.parseErrors.push({
            row: -1,
            message: `The file is larger than 10 MB. Only the first ${LARGE_FILE_ROWS.toLocaleString('en-US')} rows were read.`,
          });
        }
        resolve(parsed);
      },
      error: (error) => {
        reject(error);
      }
    });
  });
}

/**
 * Parse pasted text directly
 * @param text The string text to parse
 * @param options Parsing options
 */
export function parseText(text: string, options?: ParseOptions): ParsedData {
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

  const config = getPapaConfig(options);
  const results = Papa.parse(text, config as any) as unknown as Papa.ParseResult<unknown>;
  return transformResult(results, options);
}
