import type { PiiMatch, PiiScanResult, PiiType } from './types';
import { COLUMN_NAME_PATTERNS, VALUE_PATTERNS } from './patterns';

const RECOMMENDATION_MAP: Record<PiiType, PiiMatch['recommendation']> = {
  NAME: 'replace',
  DATE_OF_BIRTH: 'replace',
  MEDICAL_RECORD_NUMBER: 'replace',
  EMAIL: 'strip',
  PHONE: 'strip',
  ADDRESS: 'strip',
  SSN: 'strip',
  NATIONAL_ID: 'strip',
  FREE_TEXT: 'flag_for_review',
};

/**
 * Scans tabular data for Personally Identifiable Information (PII).
 * Uses a two-pass strategy: column name heuristics followed by value pattern scanning.
 * 
 * @param headers - Array of column header strings
 * @param rows - 2D array of data rows
 * @param sampleSize - Number of rows to sample for value scanning (default: 100)
 * @returns PiiScanResult detailing the findings
 */
export function detectPii(
  headers: string[],
  rows: unknown[][],
  sampleSize: number = 100
): PiiScanResult {
  const startTime = performance.now();
  const matches: PiiMatch[] = [];
  const rowsToSample = Math.min(sampleSize, rows.length);
  const piiTypes = Object.keys(COLUMN_NAME_PATTERNS) as PiiType[];

  for (let colIndex = 0; colIndex < headers.length; colIndex++) {
    const columnName = headers[colIndex] || '';
    let foundPiiType: PiiType | null = null;
    let detectionMethod: PiiMatch['detectionMethod'] | null = null;
    let confidence = 0;
    const sampleMatches: string[] = [];

    // Pass 1: Column name heuristics
    for (const type of piiTypes) {
      const patterns = COLUMN_NAME_PATTERNS[type];
      if (patterns.some((pattern) => pattern.test(columnName))) {
        foundPiiType = type;
        detectionMethod = 'column_name';
        confidence = 0.8;
        break;
      }
    }

    // Pass 2: Value pattern scanning (if applicable)
    // We scan values if we didn't find a column match, OR to increase confidence
    for (let rowIndex = 0; rowIndex < rowsToSample; rowIndex++) {
      const cellValue = rows[rowIndex]?.[colIndex];
      if (cellValue === null || cellValue === undefined || cellValue === '') continue;
      
      const strValue = String(cellValue);

      if (detectionMethod === 'column_name' && foundPiiType) {
        // If we already have a column match, let's see if values match the same type to boost confidence
        if (VALUE_PATTERNS[foundPiiType].test(strValue)) {
          confidence = 0.95;
          detectionMethod = 'both';
          if (sampleMatches.length < 3) sampleMatches.push(strValue);
        }
      } else if (foundPiiType) {
        // Already found by value_pattern in a previous row
        if (VALUE_PATTERNS[foundPiiType].test(strValue)) {
          if (sampleMatches.length < 3 && !sampleMatches.includes(strValue)) {
            sampleMatches.push(strValue);
          }
        }
      } else {
        // If no match yet, try all value patterns
        for (const type of piiTypes) {
          if (VALUE_PATTERNS[type].test(strValue)) {
            foundPiiType = type;
            detectionMethod = 'value_pattern';
            confidence = 0.7;
            if (sampleMatches.length < 3) sampleMatches.push(strValue);
            break; // Stop checking types for this cell
          }
        }
      }
    }

    if (foundPiiType) {
      matches.push({
        columnIndex: colIndex,
        columnName,
        piiType: foundPiiType,
        confidence,
        detectionMethod: detectionMethod as PiiMatch['detectionMethod'],
        sampleMatches,
        recommendation: RECOMMENDATION_MAP[foundPiiType],
      });
    }
  }

  const scanDurationMs = performance.now() - startTime;

  return {
    hasPii: matches.length > 0,
    matches,
    scannedColumns: headers.length,
    scannedRows: rowsToSample,
    scanDurationMs,
  };
}
