import type { PiiMatch, PiiScanResult, PiiType } from './types';
import {
  COLUMN_NAME_PATTERNS,
  MAY_HOLD_PERSON_NAMES,
  NAMES_SOMETHING_ELSE,
  PERSON_NAME,
  VALUE_PATTERNS,
} from './patterns';

const RECOMMENDATION_MAP: Record<PiiType, PiiMatch['recommendation']> = {
  NAME: 'replace',
  DATE_OF_BIRTH: 'replace',
  DATE: 'replace',
  MEDICAL_RECORD_NUMBER: 'replace',
  EMAIL: 'strip',
  PHONE: 'strip',
  ADDRESS: 'strip',
  SSN: 'strip',
  NATIONAL_ID: 'strip',
  FREE_TEXT: 'flag_for_review',
};

const MAX_SAMPLES = 3;

/** "patientDob" and "patient_dob" both become "patient dob". */
function splitColumnName(name: string): string {
  return name.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_.\-\s]+/g, ' ').trim();
}

/** The CSV reader turns some dates into Date objects, so they are written back as text here. */
export function cellToText(value: unknown): string {
  if (value === null || value === undefined) return '';
  return value instanceof Date ? value.toISOString() : String(value).trim();
}

/** The value patterns to try in one column. Person names count only where people are likely. */
function patternsFor(columnName: string): [PiiType, RegExp][] {
  const mayHoldNames = MAY_HOLD_PERSON_NAMES.test(columnName) && !NAMES_SOMETHING_ELSE.test(columnName);
  return mayHoldNames ? [...VALUE_PATTERNS, ['NAME', PERSON_NAME]] : VALUE_PATTERNS;
}

function scanColumn(header: string, columnIndex: number, rows: unknown[][]): PiiMatch | null {
  const name = splitColumnName(header);
  const typeFromName = COLUMN_NAME_PATTERNS.find(([, pattern]) => pattern.test(name))?.[0];

  let candidates = patternsFor(name);
  if (typeFromName) {
    // The name already decided the type. Values can only confirm it.
    const valueType = typeFromName === 'DATE_OF_BIRTH' ? 'DATE' : typeFromName;
    candidates = [...VALUE_PATTERNS, ['NAME', PERSON_NAME] as [PiiType, RegExp]].filter(([type]) => type === valueType);
  }

  let typeFromValues: PiiType | undefined;
  const sampleMatches = new Set<string>();
  for (const row of rows) {
    if (candidates.length === 0 || sampleMatches.size === MAX_SAMPLES) break;
    const text = cellToText(row[columnIndex]);
    const hit = text && candidates.find(([, pattern]) => pattern.test(text));
    if (!hit) continue;
    typeFromValues ??= hit[0];
    candidates = [hit];
    sampleMatches.add(text);
  }

  const piiType = typeFromName ?? typeFromValues;
  if (!piiType) return null;
  const foundBothWays = typeFromName && typeFromValues;
  return {
    columnIndex,
    columnName: header,
    piiType,
    confidence: foundBothWays ? 0.95 : typeFromName ? 0.8 : 0.7,
    detectionMethod: foundBothWays ? 'both' : typeFromName ? 'column_name' : 'value_pattern',
    sampleMatches: [...sampleMatches],
    recommendation: RECOMMENDATION_MAP[piiType],
  };
}

/**
 * Looks for personal data (PII, "personally identifiable information") in a table.
 * It checks the name of every column and then the values in all rows.
 */
export function detectPii(headers: string[], rows: unknown[][]): PiiScanResult {
  const startTime = performance.now();
  const matches = headers.flatMap((header, index) => scanColumn(header, index, rows) ?? []);

  return {
    hasPii: matches.length > 0,
    matches,
    scannedColumns: headers.length,
    scannedRows: rows.length,
    scanDurationMs: performance.now() - startTime,
  };
}
