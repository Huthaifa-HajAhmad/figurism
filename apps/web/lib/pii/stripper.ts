import { agesToday } from './birth-dates';
import { cellToText } from './cell-text';
import { isNobody } from './linked-columns';
import { COLUMN_NAMES, findPeople } from './person-names';
import type { PiiMatch, StrippedData, ReplacementLog, ReplacementStrategy, PiiType } from './types';

const SUBJECT = 'SUBJECT_';

const DEFAULT_STRATEGIES: Record<PiiType, ReplacementStrategy> = {
  NAME: { piiType: 'NAME', method: 'sequential_id', prefix: SUBJECT },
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

/**
 * Gives numbers such as "SUBJECT_001". The same text always gets the same one, also in another column, so a mother stays the
 * same person as a patient. That is also true when one column holds names and the other one record numbers. A "SUBJECT_001" that the table already has stays, and nobody else gets this number.
 */
function createNumbering(headers: string[], rows: unknown[][]) {
  const taken = new Set([...headers, ...rows.flat()].map(cellToText).filter((text) => /^(SUBJECT|MRN)_\d+$/.test(text)));
  const ids = new Map<string, string>();
  const countOf = new Map<string, number>();
  return (prefix: string, text: string): string => {
    // A record number such as "MRN_1234567" can be real, so it never stays.
    if (prefix === SUBJECT && /^SUBJECT_\d+$/.test(text)) return text;
    const known = ids.get(text);
    if (known) return known;
    let number = (countOf.get(prefix) ?? 0) + 1;
    const idOf = () => `${prefix}${String(number).padStart(3, '0')}`;
    while (taken.has(idOf())) number++;
    const id = idOf();
    taken.add(id);
    ids.set(text, id);
    countOf.set(prefix, number);
    return id;
  };
}

/** Keeps the four-digit year of a date in any order, such as 2024-02-28 or 28/02/2024. */
function keepYear(dateStr: string): number | 'REDACTED' {
  // A text with more digits than a date and a time have other numbers, such as a phone number.
  const [day] = dateStr.split(/[T ]\d{1,2}:/);
  // "555-1999" is a phone number too.
  if (day.replace(/\D/g, '').length > 8 || /(?<!\d)\d{3}[-. ]\d{4}(?!\d)/.test(day)) return 'REDACTED';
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

  const numberFor = createNumbering(headers, rows);

  if (matches.some(({ columnIndex }) => columnIndex === COLUMN_NAMES)) {
    const people = new Set(findPeople(headers));
    headers.forEach((name, i) => {
      if (!people.has(name)) return;
      const id = numberFor(SUBJECT, name.trim());
      // "Jane Doe" and "Jane Doe " are two columns, and each needs its own name.
      newHeaders[i] = newHeaders.slice(0, i).includes(id) ? numberFor(SUBJECT, `${name} (column ${i + 1})`) : id;
    });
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
      // Two unknown fathers must not become one person.
      if (strategy.method === 'sequential_id' && (isNobody(strValue) || match.keptValues?.has(strValue))) continue;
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
