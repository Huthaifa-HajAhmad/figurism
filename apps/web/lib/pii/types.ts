/**
 * Type definitions for PII detection and stripping module
 */

export type PiiType =
  | 'NAME'
  | 'DATE_OF_BIRTH'
  | 'DATE'
  | 'MEDICAL_RECORD_NUMBER'
  | 'EMAIL'
  | 'PHONE'
  | 'ADDRESS'
  | 'SSN'
  | 'NATIONAL_ID'
  | 'FREE_TEXT';

export interface PiiMatch {
  columnIndex: number;
  columnName: string;
  piiType: PiiType;
  confidence: number; // 0-1
  detectionMethod: 'column_name' | 'value_pattern' | 'both';
  sampleMatches: string[]; // up to 3 example values that triggered detection
  recommendation: 'strip' | 'replace' | 'flag_for_review';
  /** The number of the column that names the same people. Both columns change together, so that a family stays connected. */
  linkedTo?: number;
  /** Values of a linked column that stand for nobody, such as "control" or "wild type". They stay. */
  keptValues?: ReadonlySet<string>;
}

export interface PiiScanResult {
  hasPii: boolean;
  matches: PiiMatch[];
  scannedColumns: number;
  scannedRows: number;
  scanDurationMs: number;
}

export interface ReplacementStrategy {
  piiType: PiiType;
  method: 'sequential_id' | 'age_from_dob' | 'year_only' | 'remove';
  prefix?: string; // e.g., 'PATIENT_' for sequential_id
}

export interface StrippedData {
  headers: string[];
  rows: unknown[][];
  replacements: ReplacementLog[];
  columnsRemoved: string[];
  columnsReplaced: string[];
}

export interface ReplacementLog {
  columnName: string;
  piiType: PiiType;
  strategy: string;
  affectedRows: number;
}
