export const COLUMN_TYPES = ['numerical', 'categorical', 'text', 'date', 'boolean', 'genomic_id', 'unknown'] as const;
export type ColumnType = (typeof COLUMN_TYPES)[number];

export interface ColumnProfile {
  name: string;
  inferredType: ColumnType;
  /** True when the user chose the type. Otherwise the app found it in the values. */
  isTypeChosen?: boolean;
  confidence: number; // 0-1
  uniqueCount: number;
  nullCount: number;
  totalCount: number;
  sampleValues: unknown[];
  // Numerical stats (only for numerical columns)
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  // Categorical info
  categories?: string[];
}

import type { DecimalSign } from './cell-values';
import type { CanvasData } from '@/lib/pedigree/types';

export interface ParsedData {
  headers: string[];
  rows: unknown[][];
  rowCount: number;
  columns: ColumnProfile[];
  fileName?: string;
  /** The sheet of an Excel file that this table comes from. */
  sheetName?: string;
  parseErrors: ParseError[];
  /** True when the file was too large, so that only its first rows are here. */
  isCut?: boolean;
  canvasData?: CanvasData;
  /** How the text of the table was read. Excel and family tree files have no such choices. */
  reading?: Reading;
  /** The table before the user changed its shape, so that the user can go back to it. */
  original?: ParsedData;
  /** True when the user has already decided about the personal data that was found in this table. */
  isPersonalDataReviewed?: boolean;
  /** Columns that the user decided about before the table got a new shape. They are not searched again. */
  reviewedColumns?: string[];
}

/** What the user chose. Everything else is found automatically. */
export interface ReadingChoice {
  decimal?: DecimalSign;
  /** For example "utf-8" or "windows-1252". */
  encoding?: string;
}

export interface Reading {
  /** The original, so that it can be read again in another way. */
  source: File | string;
  decimal: DecimalSign;
  /** Pasted text has no encoding. */
  encoding?: string;
  chosen: ReadingChoice;
  /** Why some numbers stayed text. They can repeat values of the table. */
  hints: string[];
}

export interface ParseError {
  row: number;
  message: string;
}

export interface ParseOptions extends ReadingChoice {
  delimiter?: string; // auto-detect if not specified
  hasHeader?: boolean; // default true
  maxRows?: number; // for preview, default all
}
