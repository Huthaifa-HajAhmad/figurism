import type { PiiMatch, StrippedData, ReplacementLog, ReplacementStrategy, PiiType } from './types';

const DEFAULT_STRATEGIES: Record<PiiType, ReplacementStrategy> = {
  NAME: { piiType: 'NAME', method: 'sequential_id', prefix: 'SUBJECT_' },
  DATE_OF_BIRTH: { piiType: 'DATE_OF_BIRTH', method: 'age_from_dob' },
  MEDICAL_RECORD_NUMBER: { piiType: 'MEDICAL_RECORD_NUMBER', method: 'sequential_id', prefix: 'MRN_' },
  EMAIL: { piiType: 'EMAIL', method: 'remove' },
  PHONE: { piiType: 'PHONE', method: 'remove' },
  ADDRESS: { piiType: 'ADDRESS', method: 'remove' },
  SSN: { piiType: 'SSN', method: 'remove' },
  NATIONAL_ID: { piiType: 'NATIONAL_ID', method: 'remove' },
  FREE_TEXT: { piiType: 'FREE_TEXT', method: 'flag' },
};

/**
 * Calculates age in years from a date of birth string.
 */
function calculateAge(dobStr: string): number | 'REDACTED' {
  const dob = new Date(dobStr);
  if (isNaN(dob.getTime())) return 'REDACTED';
  
  const diffMs = Date.now() - dob.getTime();
  const ageDate = new Date(diffMs);
  return Math.abs(ageDate.getUTCFullYear() - 1970);
}

/**
 * Pure function to strip/replace PII from tabular data.
 * Does not mutate input arrays.
 * 
 * @param headers - Original column headers
 * @param rows - Original data rows
 * @param matches - Findings from the PII detector
 * @returns StrippedData containing new arrays and logs
 */
export function stripPii(
  headers: string[],
  rows: unknown[][],
  matches: PiiMatch[]
): StrippedData {
  // Deep clone to guarantee immutability of results structure
  const newHeaders = [...headers];
  const newRows = rows.map(row => [...row]);
  
  const replacements: ReplacementLog[] = [];
  const columnsRemoved: string[] = [];
  const columnsReplaced: string[] = [];

  // Sort matches by index descending so we can safely remove columns if needed
  // (though in this implementation we just replace with empty string as per requirements)
  const matchesToProcess = [...matches];

  for (const match of matchesToProcess) {
    const colIdx = match.columnIndex;
    const strategy = DEFAULT_STRATEGIES[match.piiType];
    let affectedRows = 0;

    if (strategy.method === 'flag') {
      // Do nothing, leave it alone for manual review
      continue;
    }

    const valueMap = new Map<string, string>();
    let seqCounter = 1;

    for (let rowIdx = 0; rowIdx < newRows.length; rowIdx++) {
      const originalValue = newRows[rowIdx][colIdx];
      if (originalValue === null || originalValue === undefined || originalValue === '') {
        continue;
      }
      
      const strValue = String(originalValue);
      affectedRows++;

      if (strategy.method === 'remove') {
        newRows[rowIdx][colIdx] = '';
      } else if (strategy.method === 'sequential_id') {
        if (!valueMap.has(strValue)) {
          const prefix = strategy.prefix || 'ID_';
          valueMap.set(strValue, `${prefix}${String(seqCounter).padStart(3, '0')}`);
          seqCounter++;
        }
        newRows[rowIdx][colIdx] = valueMap.get(strValue);
      } else if (strategy.method === 'age_from_dob') {
        newRows[rowIdx][colIdx] = calculateAge(strValue);
      }
    }

    if (strategy.method === 'remove') {
      columnsRemoved.push(match.columnName);
    } else {
      columnsReplaced.push(match.columnName);
      if (strategy.method === 'age_from_dob') {
         // Rename column to indicate age
         newHeaders[colIdx] = `${match.columnName}_AGE`;
      }
    }

    replacements.push({
      columnName: match.columnName,
      piiType: match.piiType,
      strategy: strategy.method,
      affectedRows,
    });
  }

  return {
    headers: newHeaders,
    rows: newRows,
    replacements,
    columnsRemoved,
    columnsReplaced,
  };
}
