import { expect, it } from 'vitest';
import { detectPii } from '../detector';
import { stripPii } from '../stripper';

const find = (headers: string[], rows: unknown[][]) => detectPii(headers, rows).matches;
const strip = (headers: string[], rows: unknown[][]) => stripPii(headers, rows, find(headers, rows)).rows;
const FAMILY = ['patient_id', 'father_id', 'mother_id', 'sex', 'affected'];

it('replaces record numbers of parents too, and keeps the family connected', () => {
  const rows = [['H4471', null, null, 'male', 1], ['H4472', null, null, 'female', 2], ['H4473', 'H4471', 'H4472', 'male', 2]];
  expect(find(FAMILY, rows).map(({ columnName, linkedTo }) => [columnName, linkedTo])).toEqual([['patient_id', undefined], ['father_id', 0], ['mother_id', 0]]);
  expect(strip(FAMILY, rows)).toEqual([['MRN_001', null, null, 'male', 1], ['MRN_002', null, null, 'female', 2], ['MRN_003', 'MRN_001', 'MRN_002', 'male', 2]]);
});

it('leaves other columns alone when the record numbers are as small as their values', () => {
  const rows = [[1, 0, 0, 1, 1], [2, 0, 0, 2, 1], [3, 1, 2, 1, 2]];
  expect(strip(FAMILY, rows)).toEqual([['MRN_001', 0, 0, 1, 1], ['MRN_002', 0, 0, 2, 1], ['MRN_003', 'MRN_001', 'MRN_002', 1, 2]]);
});

it('replaces the one father and the one mother of a family', () => {
  const rows = [['John Smith', '', ''], ['Mary Smith', '', ''], ['Peter Smith', 'John Smith', 'Mary Smith']];
  expect(strip(['name', 'father', 'mother'], rows)).toEqual([['SUBJECT_001', '', ''], ['SUBJECT_002', '', ''], ['SUBJECT_003', 'SUBJECT_001', 'SUBJECT_002']]);
});

it('gives one person one number when names stand in an id column', () => {
  const rows = [['John Smith', ''], ['Bob Miller', ''], ['Peter Smith', 'John Smith'], ['Ann Miller', 'Bob Miller']];
  expect(strip(['patient_id', 'father'], rows).map(([, father]) => father)).toEqual(['', '', 'MRN_001', 'MRN_002']);
});

it('replaces parents who have no row of their own', () => {
  expect(strip(['patient_id', 'father_id'], [['H1', 'H8'], ['H2', 'H8']])).toEqual([['MRN_001', 'MRN_003'], ['MRN_002', 'MRN_003']]);
  expect(strip(['subject', 'mother'], [['Ilse Aaltonen', 'Väinö Mäkelä']])[0][1]).toBe('SUBJECT_002');
});

it('leaves codes of parents that point to a column without personal data', () => {
  const rows = [['I1', 'John Smith', null], ['I2', 'Peter Smith', 'I1']];
  expect(strip(['individual_id', 'patient_name', 'father_id'], rows).map((row) => row[2])).toEqual([null, 'I1']);
});

it('finds record numbers that another column repeats', () => {
  const rows = [['H4471', 'H4471', 3], ['H4472', 'H4472', 4], ['H4473', 'H4471', 5]];
  expect(strip(['patient_id', 'donor', 'dose'], rows).map((row) => row[1])).toEqual(['MRN_001', 'MRN_002', 'MRN_001']);
});

it('keeps plain words in a column that repeats record numbers', () => {
  expect(strip(['patient_id', 'donor', 'dose'], [['H4471', 'H4471', 3], ['H4472', 'control', 4]]).map((row) => row[1])).toEqual(['MRN_001', 'control']);
});

it.each(['wild type', 'cell line', 'normal tissue'])('keeps "%s", which is not written like a record number', (label) => {
  expect(strip(['patient_id', 'donor'], [['H4471', 'H4471'], ['H4472', label]]).map((row) => row[1])).toEqual(['MRN_001', label]);
});

it('finds a repeated record number among many labels', () => {
  const rows = [['H4471', 'H4471'], ['H4472', 'wild type'], ['H4473', 'cell line'], ['H4474', 'normal tissue']];
  expect(strip(['patient_id', 'donor'], rows).map((row) => row[1])).toEqual(['MRN_001', 'wild type', 'cell line', 'normal tissue']);
});

it('replaces a person whom only the other column names', () => {
  expect(strip(['patient_id', 'donor'], [['H4471', 'H4471'], ['H4472', 'H98']]).map((row) => row[1])).toEqual(['MRN_001', 'MRN_003']);
});

it.each(['father', 'partner_1', 'sibling 3 id'])('replaces the record numbers in "%s" when these people have no row', (relative) => {
  expect(strip(['patient_id', relative], [['H4471', 'H8888'], ['H4472', 'H98']]).map((row) => row[1])).toEqual(['MRN_003', 'MRN_004']);
});

it.each([[['yes', 'no']], [['T2D', 'healthy']], [[61, 58]]])('leaves what a column says about the father: %j', (values) => {
  expect(strip(['patient_id', 'father'], values.map((value, i) => [`H447${i}`, value])).map((row) => row[1])).toEqual(values);
});

it('does not take answers about parents for people', () => {
  const rows = [['H1', 'yes', 61], ['H2', 'no', 58]];
  expect(find(['patient_id', 'father', 'mother_age'], rows)).toHaveLength(1);
});

it('keeps the words for a missing person', () => {
  expect(strip(['patient_name', 'father'], [['Jane Doe', 'unknown'], ['John Doe', 'NA'], ['Ann Doe', 'John Doe']]).map((row) => row[1])).toEqual(['unknown', 'NA', 'SUBJECT_002']);
});

it('links parents also when a column of codes, such as the sex, shares more of their small numbers', () => {
  const rows = [['1', '1', '1'], ['3', '2', '2'], ['4', '0', '1']];
  expect(strip(['patient_id', 'father_id', 'sex'], rows)).toEqual([['MRN_001', 'MRN_001', '1'], ['MRN_002', 'MRN_004', '2'], ['MRN_003', '0', '1']]);
});

it.each([[['I1', 'I2', ''], 'I1'], [['1', '2', ''], '1']])('leaves a father who points to harmless codes, also when one code is missing: %j', (ids, father) => {
  const rows = [[ids[0], 'H1', null], [ids[1], 'H2', father], [ids[2], 'H3', null]];
  expect(strip(['individual_id', 'patient_id', 'father_id'], rows).map((row) => row[2])).toEqual([null, father, null]);
});
