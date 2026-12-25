import { agesToday } from './birth-dates';
import { cellToText } from './detector';
import { COLUMN_NAMES, findPeople } from './person-names';
import type { PiiMatch, StrippedData, ReplacementLog, ReplacementStrategy, PiiType } from './types';

const DEFAULT_STRATEGIES: Record<PiiType, ReplacementStrategy> = {
  NAME: { piiType: 'NAME', method: 'sequential_id', prefix: 'SUBJECT_' },
  DATE_OF_BIRTH: { piiType: 'DATE_OF_BIRTH', method: 'age_from_dob' },
  DATE: { piiType: 'DATE', method: 'year_only' },
  MEDICAL_RECORD_NUMBER: { piiType: 'MEDICAL_RECORD_NUMBER', method: 'sequential_id', prefix: 'MRN_' },
  EMAIL: { piiType: 'EMAIL', method: 'remove' },
  PHONE: { piiType: 'PHONE', method: 'remove' },
  ADDRESS: { piiType: 'ADDRESS', method: 'remove' },
  SSN: { piiType: 'SSN', method: 'remove' },
  NATIONAL_ID: { piiType: 'NATIONAL_ID', method: 'remove' },
  FREE_TEXT: { piiType: 'FREE_TEXT', method: 'remove' },
};

/** Gives numbers such as "SUBJECT_001". The same text always gets the same one, also in another column, so a mother stays the same person as a patient. */
function createNumbering() {
  const known = new Map<string, Map<string, string>>();
  return (prefix: string, text: string): string => {
    const ids = known.get(prefix) ?? new Map<string, string>();
    known.set(prefix, ids);
    const id = ids.get(text) ?? `${prefix}${String(ids.size + 1).padStart(3, '0')}`;
    ids.set(text, id);
    return id;
  };
}

/** Keeps the four-digit year of a date in any order, such as 2024-02-28 or 28/02/2024. */
function keepYear(dateStr: string): number | 'REDACTED' {
  // A text with more digits than a date and a time have other numbers, such as a phone number.
  const [day] = dateStr.split(/[T ]\d{1,2}:/);
  if (day.replace(/\D/g, '').length > 8) return 'REDACTED';
  const year = dateStr.match(/(?<!\d)(?:19|20)\d\d(?!\d)/)?.[0];
  return year ? Number(year) : 'REDACTED';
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

  const numberFor = createNumbering();

  if (matches.some(({ columnIndex }) => columnIndex === COLUMN_NAMES)) {
    const people = new Set(findPeople(headers));
    headers.forEach((name, i) => { if (people.has(name)) newHeaders[i] = numberFor(DEFAULT_STRATEGIES.NAME.prefix!, name.trim()); });
  }

  for (const match of matches.filter(({ columnIndex }) => columnIndex !== COLUMN_NAMES)) {
    const colIdx = match.columnIndex;
    const strategy = DEFAULT_STRATEGIES[match.piiType];
    let affectedRows = 0;

    // The dates of a column share one order, so they are read together.
    const ages = strategy.method === 'age_from_dob' ? agesToday(rows.map((row) => cellToText(row[colIdx]))) : [];

    for (let rowIdx = 0; rowIdx < newRows.length; rowIdx++) {
      const originalValue = newRows[rowIdx][colIdx];
      if (originalValue === null || originalValue === undefined || originalValue === '') {
        continue;
      }
      
      const strValue = cellToText(originalValue);
      affectedRows++;

      if (strategy.method === 'remove') {
        newRows[rowIdx][colIdx] = '';
      } else if (strategy.method === 'sequential_id') {
        newRows[rowIdx][colIdx] = numberFor(strategy.prefix || 'ID_', strValue);
      } else if (strategy.method === 'age_from_dob') {
        newRows[rowIdx][colIdx] = ages[rowIdx];
      } else if (strategy.method === 'year_only') {
        newRows[rowIdx][colIdx] = keepYear(strValue);
      }
    }

    if (strategy.method === 'remove') {
      columnsRemoved.push(match.columnName);
    } else {
      columnsReplaced.push(match.columnName);
      if (strategy.method === 'age_from_dob') {
         // The figure must not show this age as the age at the time of the study.
         newHeaders[colIdx] = `${match.columnName}_AGE_TODAY`;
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
