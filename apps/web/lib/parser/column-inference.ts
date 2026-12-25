import { isLimit } from '../charts/limits';
import { holdsIdentifiers } from './cell-values';
import type { ColumnProfile } from './types';

/**
 * Helper to compute median
 */
function getMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

const BOOLEAN_VALUES = new Set([
  'true', 'false', 'yes', 'no', '1', '0', 't', 'f', 'y', 'n'
]);

const NUMERIC_DATE = /^(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{4})/;
const MONTH_NAME = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i;

/** Genes such as SEP-2 and MAR-1 look like a month with a day. */
const GENE_LIKE_MONTH = /^[A-Z]{3,}[- ]?\d{1,2}$/;
/** Words for a missing value. They say nothing about the kind of a column. */
export const MISSING_VALUE = /^(n\/?a|#n\/a|nan|null|\.|-)$/i;

/**
 * Checks if a value looks like a date.
 * Date.parse alone is not enough: browsers read "Sample 1" as 1 January 2001.
 */
export function isDateValue(value: unknown, text: string): boolean {
  if (value instanceof Date || NUMERIC_DATE.test(text)) return true;
  return !GENE_LIKE_MONTH.test(text) && MONTH_NAME.test(text) && /\d/.test(text) && !isNaN(Date.parse(text));
}

/**
 * Infer types for a dataset
 * @param headers Array of column names
 * @param rows Array of rows, where each row is an array of values (aligned with headers)
 * @returns Array of column profiles
 */
export function inferColumnTypes(headers: string[], rows: unknown[][]): ColumnProfile[] {
  return headers.map((header, colIndex) => {
    const values = rows.map(row => row[colIndex]);

    let nullCount = 0;
    const nonNullValues: unknown[] = [];
    
    values.forEach(val => {
      if (val === null || val === undefined || val === '') {
        nullCount++;
      } else {
        nonNullValues.push(val);
      }
    });

    const totalCount = values.length;
    const validCount = nonNullValues.length;
    
    const uniqueValues = new Set(nonNullValues);
    const uniqueCount = uniqueValues.size;

    const profile: ColumnProfile = {
      name: header,
      inferredType: 'unknown',
      confidence: 0,
      uniqueCount,
      nullCount,
      totalCount,
      sampleValues: values.slice(0, 10),
    };

    if (validCount === 0) {
      return profile;
    }

    // Type counters
    let numberCount = 0;
    let booleanCount = 0;
    let dateCount = 0;
    let genomicIdCount = 0;
    
    const numericValues: number[] = [];
    const headerLower = header.toLowerCase();

    // Column name heuristics for boosting
    const isPvalueHint = /p_value|pvalue|p\.value|padj|fdr/.test(headerLower);
    const isGeneHint = /gene|symbol|hugo/.test(headerLower) && !/type|class|count|length/.test(headerLower);
    const isDateHint = /date|time|dob/.test(headerLower);
    const isCategoricalHint = /sex|gender|group|category|type|class/.test(headerLower);

    const areIdentifiers = holdsIdentifiers(nonNullValues);

    nonNullValues.forEach(val => {
      const strVal = String(val).trim();
      const strValLower = strVal.toLowerCase();

      // Number check. "007" is an identifier, even though it can be read as a number.
      if (!areIdentifiers && strVal !== '' && Number.isFinite(Number(strVal))) {
        numberCount++;
        numericValues.push(Number(strVal));
      } else if (isLimit(strVal)) {
        // "<0.001" belongs in a column of numbers, but it is no exact value for the mean and the others below.
        numberCount++;
      }

      // Boolean check
      if (BOOLEAN_VALUES.has(strValLower)) {
        booleanCount++;
      }

      // Date check
      if (isDateValue(val, strVal)) {
        dateCount++;
      }

      // Genomic ID check
      const isGene = isGeneHint && /^[A-Z][\w.-]{1,19}$/.test(strVal);
      const isRsId = /^rs\d+$/i.test(strVal);
      const isChrPos = /^chr[0-9XY]+:[0-9]+/i.test(strVal);
      if (isGene || isRsId || isChrPos) {
        genomicIdCount++;
      }
    });

    // Ratios
    const missingCount = nonNullValues.filter((value) => typeof value === 'string' && MISSING_VALUE.test(value.trim())).length;
    const numRatio = numberCount / Math.max(1, validCount - missingCount);
    const boolRatio = booleanCount / validCount;
    const dateRatio = dateCount / validCount;
    const genomicRatio = genomicIdCount / validCount;
    const cardinalityRatio = uniqueCount / validCount;

    // Determine type
    if (genomicRatio > 0.5 || (genomicRatio > 0.3 && isGeneHint)) {
      profile.inferredType = 'genomic_id';
      profile.confidence = Math.min(genomicRatio + (isGeneHint ? 0.3 : 0), 1);
    } else if (numRatio > 0.8 || (numRatio > 0.5 && isPvalueHint)) {
      profile.inferredType = 'numerical';
      profile.confidence = Math.min(numRatio + (isPvalueHint ? 0.2 : 0), 1);
      
      if (numericValues.length === 0) return profile;
      // Math.min(...values) fails on very long columns, because it passes every value as an argument.
      profile.min = numericValues.reduce((a, b) => Math.min(a, b));
      profile.max = numericValues.reduce((a, b) => Math.max(a, b));
      profile.mean = numericValues.reduce((a, b) => a + b, 0) / numericValues.length;
      profile.median = getMedian(numericValues);
    } else if (boolRatio > 0.9) {
      profile.inferredType = 'boolean';
      profile.confidence = boolRatio;
    } else if (dateRatio > 0.8 || (dateRatio > 0.5 && isDateHint)) {
      profile.inferredType = 'date';
      profile.confidence = Math.min(dateRatio + (isDateHint ? 0.2 : 0), 1);
    } else if ((cardinalityRatio < 0.2 && uniqueCount <= 50) || isCategoricalHint) {
      profile.inferredType = 'categorical';
      // Confidence is higher if cardinality is lower
      profile.confidence = Math.min(1 - cardinalityRatio + (isCategoricalHint ? 0.2 : 0), 1);
      profile.categories = Array.from(uniqueValues).map(String);
    } else {
      profile.inferredType = 'text';
      profile.confidence = cardinalityRatio; // High cardinality means more confidence it's free text
    }

    return profile;
  });
}
