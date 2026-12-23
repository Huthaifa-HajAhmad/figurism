import Papa from 'papaparse';
import type { ParsedData, ParseOptions, ParseError } from './types';
import { inferColumnTypes } from './column-inference';
import { parsePproData } from './ppro-parser';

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

  return new Promise((resolve, reject) => {
    let parseOptions = options;
    
    // For large files (>10MB), only preview the first 10000 rows if not explicitly set
    if (file.size > 10 * 1024 * 1024 && (!options || !options.maxRows)) {
      parseOptions = { ...options, maxRows: 10000 };
    }

    const config = getPapaConfig(parseOptions);

    Papa.parse(file, {
      ...config,
      encoding: options?.encoding || 'utf-8',
      complete: (results) => {
        resolve(transformResult(results, parseOptions, file.name));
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
