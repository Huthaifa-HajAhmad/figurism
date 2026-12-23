import type { ColumnProfile, ColumnType } from './types';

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

/**
 * Checks if a value looks like a date.
 */
function isDateString(val: string): boolean {
  if (!val || val.length < 6) return false; // Too short to be a meaningful date
  const isoMatch = /^(\d{4}[-/]\d{2}[-/]\d{2}|\d{2}[-/]\d{2}[-/]\d{4})/;
  if (isoMatch.test(val)) return true;
  const parsed = Date.parse(val);
  return !isNaN(parsed);
}

/**
 * Infer types for a dataset
 * @param headers Array of column names
 * @param rows Array of rows, where each row is an array of values (aligned with headers)
 * @returns Array of column profiles
 */
export function inferColumnTypes(headers: string[], rows: unknown[][]): ColumnProfile[] {
  return headers.map((header, colIndex) => {
    const allValues = rows.map(row => row[colIndex]);
    const sampleValues = allValues.slice(0, 200); // Analyze first min(rows.length, 200)

    let nullCount = 0;
    const nonNullValues: unknown[] = [];
    
    sampleValues.forEach(val => {
      if (val === null || val === undefined || val === '') {
        nullCount++;
      } else {
        nonNullValues.push(val);
      }
    });

    const totalCount = sampleValues.length;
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
      sampleValues: sampleValues.slice(0, 10), // keep just a few for actual profile sample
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
    const isGeneHint = /gene|symbol|hugo/.test(headerLower);
    const isDateHint = /date|time|dob/.test(headerLower);
    const isCategoricalHint = /sex|gender|group|category|type|class/.test(headerLower);

    nonNullValues.forEach(val => {
      const strVal = String(val).trim();
      const strValLower = strVal.toLowerCase();

      // Number check
      if (typeof val === 'number' || (!isNaN(Number(strVal)) && strVal !== '')) {
        numberCount++;
        numericValues.push(Number(strVal));
      }

      // Boolean check
      if (BOOLEAN_VALUES.has(strValLower)) {
        booleanCount++;
      }

      // Date check
      if (typeof val === 'string' && isDateString(strVal)) {
        dateCount++;
      }

      // Genomic ID check
      const isGene = /^[A-Z]{1,2}\d{1,5}[A-Z]?$/.test(strVal) && isGeneHint;
      const isRsId = /^rs\d+$/i.test(strVal);
      const isChrPos = /^chr[0-9XY]+:[0-9]+/i.test(strVal);
      if (isGene || isRsId || isChrPos) {
        genomicIdCount++;
      }
    });

    // Ratios
    const numRatio = numberCount / validCount;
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
      
      profile.min = Math.min(...numericValues);
      profile.max = Math.max(...numericValues);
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
