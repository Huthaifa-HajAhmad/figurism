import { describe, it, expect } from 'vitest';
import { detectPii } from '../detector';
import { stripPii } from '../stripper';
import { PiiMatch } from '../types';

describe('PII Stripper', () => {
  it('replaces names with sequential IDs consistently', () => {
    const headers = ['id', 'patient_name'];
    const rows = [[1, 'John Doe'], [2, 'Jane Doe'], [3, 'John Doe']];
    const matches: PiiMatch[] = [{
      columnIndex: 1,
      columnName: 'patient_name',
      piiType: 'NAME',
      confidence: 1,
      detectionMethod: 'column_name',
      sampleMatches: [],
      recommendation: 'replace',
    }];
    
    const result = stripPii(headers, rows, matches);
    
    expect(result.rows[0][1]).toBe('SUBJECT_001');
    expect(result.rows[1][1]).toBe('SUBJECT_002');
    expect(result.rows[2][1]).toBe('SUBJECT_001'); // Consistent ID for same name
    expect(result.columnsReplaced).toContain('patient_name');
  });

  it('converts DOB to age', () => {
    const headers = ['id', 'dob'];
    // Assuming today's year is dynamically greater, let's use a fixed far past date for testing logic
    const rows = [[1, '1990-01-01'], [2, 'invalid_date']];
    const matches: PiiMatch[] = [{
      columnIndex: 1,
      columnName: 'dob',
      piiType: 'DATE_OF_BIRTH',
      confidence: 0.95,
      detectionMethod: 'both',
      sampleMatches: [],
      recommendation: 'replace',
    }];

    const result = stripPii(headers, rows, matches);
    
    expect(typeof result.rows[0][1]).toBe('number'); // age
    expect(result.rows[1][1]).toBe('REDACTED'); // invalid date handling
    expect(result.headers[1]).toBe('dob_AGE_TODAY'); // header rename
  });

  it('removes EMAIL, PHONE, SSN (replaces with empty string)', () => {
    const headers = ['email', 'phone'];
    const rows = [['test@test.com', '123-456-7890']];
    const matches: PiiMatch[] = [
      { columnIndex: 0, columnName: 'email', piiType: 'EMAIL', confidence: 1, detectionMethod: 'column_name', sampleMatches: [], recommendation: 'strip' },
      { columnIndex: 1, columnName: 'phone', piiType: 'PHONE', confidence: 1, detectionMethod: 'column_name', sampleMatches: [], recommendation: 'strip' },
    ];

    const result = stripPii(headers, rows, matches);

    expect(result.rows[0][0]).toBe('');
    expect(result.rows[0][1]).toBe('');
    expect(result.columnsRemoved).toContain('email');
    expect(result.columnsRemoved).toContain('phone');
  });

  it('removes free text, because names inside it cannot be found reliably', () => {
    const matches: PiiMatch[] = [{
      columnIndex: 0,
      columnName: 'notes',
      piiType: 'FREE_TEXT',
      confidence: 0.8,
      detectionMethod: 'column_name',
      sampleMatches: [],
      recommendation: 'flag_for_review',
    }];

    expect(stripPii(['notes'], [['Seen by Dr. Smith']], matches).rows[0][0]).toBe('');
  });

  it('keeps only the year of a date', () => {
    const matches: PiiMatch[] = [{
      columnIndex: 0,
      columnName: 'admitted',
      piiType: 'DATE',
      confidence: 0.7,
      detectionMethod: 'value_pattern',
      sampleMatches: [],
      recommendation: 'replace',
    }];

    const rows = [['2024-02-28'], ['28/02/2023'], [new Date('2022-06-01T10:00:00Z')], ['soon']];
    expect(stripPii(['admitted'], rows, matches).rows.flat()).toEqual([2024, 2023, 2022, 'REDACTED']);
  });

  it('does not mutate original data arrays', () => {
    const headers = ['patient_name'];
    const rows = [['John Doe']];
    const matches: PiiMatch[] = [{
      columnIndex: 0,
      columnName: 'patient_name',
      piiType: 'NAME',
      confidence: 0.9,
      detectionMethod: 'column_name',
      sampleMatches: [],
      recommendation: 'replace',
    }];

    const result = stripPii(headers, rows, matches);

    expect(rows[0][0]).toBe('John Doe'); // Unchanged original
    expect(result.rows[0][0]).toBe('SUBJECT_001'); // Changed copy
    expect(result.rows).not.toBe(rows);
    expect(result.rows[0]).not.toBe(rows[0]);
  });

  it('generates an accurate replacement log', () => {
    const headers = ['email'];
    const rows = [['test1@test.com'], ['test2@test.com']];
    const matches: PiiMatch[] = [{
      columnIndex: 0,
      columnName: 'email',
      piiType: 'EMAIL',
      confidence: 1,
      detectionMethod: 'column_name',
      sampleMatches: [],
      recommendation: 'strip'
    }];

    const result = stripPii(headers, rows, matches);

    expect(result.replacements).toHaveLength(1);
    expect(result.replacements[0]).toEqual({
      columnName: 'email',
      piiType: 'EMAIL',
      strategy: 'remove',
      affectedRows: 2,
    });
  });
});

it('replaces column names that are names of people, and leaves the others', () => {
  const headers = ['Gene', 'Jane Doe', 'Mean', 'John Smith'];
  const rows = [['TP53', 1, 2, 3]];
  const stripped = stripPii(headers, rows, detectPii(headers, rows).matches);
  expect(stripped.headers).toEqual(['Gene', 'SUBJECT_001', 'Mean', 'SUBJECT_002']);
  expect(stripped.rows).toEqual(rows);
});

it('does not take the end of a phone number for a year', () => {
  const match = { columnIndex: 0, columnName: 'seen', piiType: 'DATE' as const, confidence: 1, detectionMethod: 'both' as const, sampleMatches: [], recommendation: 'replace' as const };
  const rows = [['Call 202-555-1999'], ['3 March 2019'], ['2024-01-15T10:00:00.000Z'], ['2020'], ['28/02/2024 14:30:05']];
  expect(stripPii(['seen'], rows, [match]).rows).toEqual([['REDACTED'], [2019], [2024], [2020], [2024]]);
});

const strip = (headers: string[], rows: unknown[][]) => stripPii(headers, rows, detectPii(headers, rows).matches);

it('also replaces a repeated name, which gets a number when the file is read', () => {
  const { headers } = strip(['Gene', 'Jane Doe', 'Jane Doe_1', 'John Smith'], [['TP53', 1, 2, 3]]);
  expect(headers).toEqual(['Gene', 'SUBJECT_001', 'SUBJECT_002', 'SUBJECT_003']);
});

it('gives a person the same number everywhere, and never one number to two people', () => {
  const { headers, rows } = strip(['name', 'Jane Doe', 'John Smith'], [['Alice Brown', 1, 2], ['Jane Doe', 3, 4]]);
  expect(headers).toEqual(['name', 'SUBJECT_001', 'SUBJECT_002']);
  expect(rows).toEqual([['SUBJECT_003', 1, 2], ['SUBJECT_001', 3, 4]]);
});

it('keeps the year of a time before ten o\'clock', () => {
  expect(strip(['visit_date'], [['2024-01-15 9:30:00'], ['2024-01-15 09:30:00']]).rows).toEqual([[2024], [2024]]);
});

it('never gives a number that already stands for somebody else in the table', () => {
  const { rows } = strip(['patient_name'], [['SUBJECT_001'], ['Jane Doe'], ['SUBJECT_002'], ['John Smith']]);
  expect(rows).toEqual([['SUBJECT_001'], ['SUBJECT_003'], ['SUBJECT_002'], ['SUBJECT_004']]);
});

it('also replaces record numbers that look like the new ones', () => {
  expect(strip(['mrn'], [['MRN_1234567'], ['MRN_001']]).rows).toEqual([['MRN_002'], ['MRN_003']]);
});

const stripAll = (headers: string[], rows: unknown[][]) => stripPii(headers, rows, detectPii(headers, rows).matches);

it('gives nobody a number that the table already has with spaces around it', () => {
  expect(stripAll(['patient_name', 'crp'], [['Jane Doe', 1], [' SUBJECT_001 ', 2]]).rows).toEqual([['SUBJECT_002', 1], ['SUBJECT_001', 2]]);
});

it.each([['Jane Doe', 'Jane Doe '], ['Jane Doe ', 'Jane Doe']])('keeps two columns apart whose names differ only in spaces: %j, %j', (first, second) => {
  expect(stripAll(['Gene', first, second, 'John Smith'], [['TP53', 1, 2, 3]]).headers).toEqual(['Gene', 'SUBJECT_001', 'SUBJECT_002', 'SUBJECT_003']);
});

it('does not take the end of a phone number for a year', () => {
  expect(stripAll(['visit_date'], [['2024-02-28'], ['Call 555-1999']]).rows).toEqual([[2024], ['REDACTED']]);
});
