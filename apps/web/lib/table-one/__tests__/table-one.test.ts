import { describe, expect, it, vi } from 'vitest';
import { readableAxisName } from '@/lib/charts/axis-names';
import { parseText } from '@/lib/parser/csv-parser';
import { readTableFacts } from '@/lib/templates/table-facts';
import { formatNumbers, type NumberDisplay } from '../format';
import { findSmallCounts } from '../small-counts';
import { findParticipants, findRepeats, suggestGroup, suggestRows } from '../suggest';
import { buildTableOne, prepareTableOne } from '../summarize';
import type { Display, TableOne } from '../types';

const factsOf = (text: string) => readTableFacts(parseText(text));
const tableOf = (columns: Record<string, unknown[]>) => {
  const names = Object.keys(columns);
  return factsOf([names.join(','), ...columns[names[0]].map((_, i) => names.map((name) => columns[name][i]).join(','))].join('\n'));
};
/** The finished table as text, for example { "Yes": ["1 (50.0%)", …] }. */
const read = (table: TableOne) => Object.fromEntries(table.rows.map(({ label, cells }) => [label, cells.map(({ text }) => text)]));
const choice = (column: string, display: Display) => ({ column, label: column, display, isIncluded: true });
const suggestionFor = (facts: ReturnType<typeof factsOf>, column: string, group: string | null = null) =>
  suggestRows(facts, group, []).find((row) => row.column === column)!;

describe('counts', () => {
  const facts = tableOf({ arm: ['A', 'A', 'A', 'B', 'B', ''], pain: ['Yes', 'No', '', 'Yes', 'NA', 'Yes'] });
  const table = buildTableOne(facts, 'arm', [choice('pain', 'entries')]);

  it('take the percent of the participants with a value, and count missing values of all', () => {
    expect(table.columns).toEqual([{ name: 'A', count: 3 }, { name: 'B', count: 2 }, { name: 'Total', count: 5 }]);
    expect(read(table)).toEqual({
      'pain, n (%)': [], Yes: ['1 (50.0%)', '1 (100.0%)', '2 (66.7%)'], No: ['1 (50.0%)', '0 (0.0%)', '1 (33.3%)'],
      Missing: ['1 (33.3%)', '1 (50.0%)', '2 (40.0%)'],
    });
  });

  it('say which rows are left out and how the percent is calculated', () => {
    expect(table.notes).toContain('1 row without an entry in "arm" is left out.');
    expect(table.notes.join(' ')).toMatch(/Percentages of the entries leave out missing values/);
  });

  it('can stand in one row for yes and no, and always name the entry', () => {
    expect(read(buildTableOne(facts, null, [choice('pain', 'yes')]))).toEqual({ 'pain: Yes, n (%)': ['3 (75.0%)'], Missing: ['2 (33.3%)'] });
  });

  it('do not write a small share as nothing, or almost all as all', () => {
    const many = tableOf({ x: [...Array(2999).fill('a'), 'b'] });
    expect(read(buildTableOne(many, null, [choice('x', 'entries')]))).toMatchObject({ a: ['2999 (>99.9%)'], b: ['1 (<0.1%)'] });
  });

  it('follow the order of stages, and not of the table', () => {
    const stages = tableOf({ stage: ['III', 'I', 'II', 'I'] });
    expect(buildTableOne(stages, null, [choice('stage', 'entries')]).rows.map(({ label }) => label)).toEqual(['stage, n (%)', 'I', 'II', 'III']);
  });
});

describe('numbers', () => {
  it('give the mean and SD, the median with quartiles, and the median with range', () => {
    // R: mean(x) 7.111, sd(x) 12.394, quantile(x) 1 2 3 4 40.
    const facts = tableOf({ days: [1, 2, 2, 3, 3, 4, 4, 5, 40] });
    const cellOf = (display: Display) => Object.entries(read(buildTableOne(facts, null, [choice('days', display)])))[0];
    expect(cellOf('mean-sd')).toEqual(['days, mean (SD)', ['7.1 (12.4)']]);
    expect(cellOf('median-iqr')).toEqual(['days, median (Q1–Q3)', ['3.0 (2.0–4.0)']]);
    expect(cellOf('median-range')).toEqual(['days, median (min–max)', ['3.0 (1–40)']]);
  });

  it('leave out limits and text with a note, and give one value no SD', () => {
    const facts = tableOf({ arm: ['A', 'A', 'A', 'A', 'B', 'C'], crp: [2, 4, '<0.001', '', 5, ''] });
    const table = buildTableOne(facts, 'arm', [choice('crp', 'mean-sd')]);
    expect(read(table)).toEqual({ 'crp, mean (SD)': ['3.0 (1.4)', '5.0 (—)', '—', '3.7 (1.5)'], Missing: ['1 (25.0%)', '0 (0.0%)', '1 (100.0%)', '2 (33.3%)'] });
    expect(table.notes).toContain('"crp": 1 value is only a limit, such as "<0.001", and is left out.');
  });

  it('keep enough digits for small values', () => {
    const facts = tableOf({ level: [0.0012, 0.0014, 0.0019] });
    expect(read(buildTableOne(facts, null, [choice('level', 'mean-sd')]))).toEqual({ 'level, mean (SD)': ['0.00150 (0.00036)'] });
  });
});

describe('the digits', () => {
  const cellOf = (values: number[], display: Display) => Object.values(read(buildTableOne(tableOf({ x: values }), null, [choice('x', display)])))[0][0];

  it('never write a small value as zero', () => {
    expect(cellOf([1e-7, 2e-7, 3e-7], 'median-range')).toBe('0.00000020 (0.0000001–0.0000003)');
    expect(cellOf([0.0005, 0.0005, 0.0005], 'mean-sd')).toBe('0.00050 (0.00000)');
    expect(cellOf([0.0005], 'mean-sd')).toBe('0.00050 (—)');
    // One very large value makes the SD large, but the median and quartiles stay small.
    expect(cellOf([0.001, 0.002, 0.003, 0.004, 0.005, 0.006, 50], 'median-iqr')).toBe('0.0040 (0.0025–0.0055)');
    expect(cellOf([0.001, 20, 30, 40, 50], 'median-range')).toBe('30.00 (0.001–50.000)');
  });

  it('show the values of a small group beside a group with large values', () => {
    const facts = tableOf({ arm: ['A', 'A', 'B', 'B'], x: [0.001, 0.003, 50, 90] });
    expect(Object.values(read(buildTableOne(facts, 'arm', [choice('x', 'mean-sd')])))[0][0]).toBe('0.002 (0.001)');
  });

  it('write no minus before zero', () => {
    expect(cellOf([-10, 10, -0.01], 'mean-sd')).toBe('0.00 (10.00)');
  });
});

it('calculates a column only once while the user types a name', () => {
  const facts = tableOf({ age: [1, 2, 3], sex: ['m', 'f', 'm'] });
  const build = prepareTableOne(facts, null);
  build([choice('age', 'mean-sd'), choice('sex', 'entries')]);
  const readRow = vi.spyOn(facts.rows, 'map');
  expect(read(build([{ ...choice('age', 'mean-sd'), label: 'Age' }, choice('sex', 'entries')]))).toHaveProperty(['Age, mean (SD)']);
  expect(readRow).not.toHaveBeenCalled();
});

describe('the suggested rows', () => {
  it('use names for categories and leave out what describes nobody', () => {
    const n = 12;
    const facts = tableOf({
      patient_id: Array.from({ length: n }, (_, i) => `P${i + 101}`), arm: Array.from({ length: n }, (_, i) => (i % 2 ? 'Drug' : 'Placebo')),
      age: Array.from({ length: n }, (_, i) => 41 + i * 2), stage: Array.from({ length: n }, (_, i) => (i % 3) + 1),
      smoker: Array.from({ length: n }, (_, i) => i % 2), asthma: Array.from({ length: n }, (_, i) => (i % 3 ? 'no' : 'yes')),
      visit_date: Array.from({ length: n }, (_, i) => `2024-01-${10 + i}`), note: Array.from({ length: n }, (_, i) => `came by bus ${i} again`),
    });
    const rows = suggestRows(facts, 'arm', []);
    expect(rows.map(({ column }) => column)).not.toContain('arm');
    expect(Object.fromEntries(rows.map(({ column, isIncluded, display }) => [column, isIncluded && display]))).toEqual({
      // Nobody told the app that 1 means yes, so both codes are shown.
      patient_id: false, age: 'mean-sd', stage: 'entries', smoker: 'entries', asthma: 'yes', visit_date: false, note: false,
    });
    expect(rows.every(({ reason }) => reason.length > 0)).toBe(true);
    expect(suggestRows(facts, 'arm', ['age']).find(({ column }) => column === 'age')).toMatchObject({ isIncluded: false });
  });

  it('prefer the median when a value lies far away, or when the SD is as large as the mean', () => {
    const far = suggestionFor(tableOf({ stay: [1, 2, 2, 3, 3, 4, 4, 5, 40] }), 'stay');
    expect(far.display).toBe('median-iqr');
    expect(far.reason).toContain('40');
    expect(suggestionFor(tableOf({ load: [1, 1.2, 1.5, 2, 9, 14, 20.5, 33] }), 'load').display).toBe('median-iqr');
    expect(suggestionFor(tableOf({ age: [41, 44, 52, 55, 58, 61, 63, 70] }), 'age').display).toBe('mean-sd');
  });

  it('choose the groups only when one column clearly names them', () => {
    const sex = ['m', 'f', 'm', 'f'];
    expect(suggestGroup(tableOf({ sex, treatment: ['a', 'a', 'b', 'b'], age: [1, 2, 3, 4] }), []).column).toBe('treatment');
    expect(suggestGroup(tableOf({ sex, age_group: ['a', 'a', 'b', 'b'] }), [])).toMatchObject({ column: null, options: ['sex', 'age_group'] });
    expect(suggestGroup(tableOf({ arm: ['a', 'a', 'b', 'b'], cohort: ['x', 'y', 'x', 'y'] }), []).column).toBeNull();
  });

  it('offer codes, doses and unusual names as groups, and suggest no name that says nothing', () => {
    const codes = (name: string, values: unknown[]) => suggestGroup(tableOf({ [name]: values, age: values.map((_, i) => 40.5 + i) }), []);
    expect(codes('allocation', [1, 1, 1, 2, 2, 2])).toEqual({ column: 'allocation', options: ['allocation'] });
    expect(codes('dose', [0, 0, 50, 50, 100, 100])).toEqual({ column: null, options: ['dose'] });
    expect(codes('treated', [0, 0, 0, 1, 1, 1, 'NA']).options).toEqual(['treated']);
    expect(codes('name', ['a', 'a', 'b', 'b']).column).toBeNull();
    expect(codes('性別', ['a', 'a', 'b', 'b']).column).toBeNull();
  });

  it('describe only the participants who are in a group', () => {
    const facts = tableOf({ arm: ['A', 'A', 'A', 'B', 'B', 'B', ''], smoker: ['Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'No'] });
    expect(suggestionFor(facts, 'smoker', 'arm')).toMatchObject({ display: 'entries', displays: ['entries'] });
  });

  it('say nothing about values that the app did not see', () => {
    const codes = tableOf({ treated: [0, 0, 1, 1, 'NA'] });
    expect(suggestionFor(codes, 'treated').display).toBe('entries');
    const limits = tableOf({ crp: ['<0.5', '<0.5', '<0.5', '<0.5', '<0.5'] });
    expect(suggestionFor(limits, 'crp')).toMatchObject({ isIncluded: false, displays: ['entries'] });
    const few = tableOf({ arm: ['A', 'A', 'B', 'B'], crp: [1.5, 2, 3, 1000] });
    expect(suggestionFor(few, 'crp', 'arm').reason).toMatch(/too few values/);
    // Each group is small, but all values together show the unusual one.
    const split = tableOf({ arm: ['A', 'A', 'A', 'A', 'B', 'B', 'B', 'B'], crp: [1.5, 2, 3, 1000, 1, 2, 3, 2] });
    expect(suggestionFor(split, 'crp', 'arm').display).toBe('median-iqr');
    const same = tableOf({ delta: [-1, 0, 0, 0, 0, 0, 0, 100.5] });
    expect(suggestionFor(same, 'delta')).toMatchObject({ display: 'median-iqr', reason: expect.stringMatching(/half of the values/) });
    const withLimit = tableOf({ crp: Array.from({ length: 20 }, (_, i) => (i % 5 === 4 ? '<1' : (i % 5) + 1)) });
    expect(suggestionFor(withLimit, 'crp').reason).not.toMatch(/whole numbers/);
  });

  it('count words when the user calls their column a number', () => {
    const data = parseText(['status', ...Array.from({ length: 9 }, (_, i) => ['Mild', 'Moderate', 'Severe'][i % 3])].join('\n'));
    const facts = readTableFacts({ ...data, columns: data.columns.map((column) => ({ ...column, inferredType: 'numerical' as const })) });
    expect(suggestionFor(facts, 'status')).toMatchObject({ display: 'entries', displays: ['entries'], reason: 'It has 3 different entries.' });
  });

  it('take a name such as "constructor" as it is', () => {
    expect(readableAxisName('constructor_score')).toBe('Constructor score');
    expect(readableAxisName('dose_per_valueOf')).toBeNull();
  });

  it('notice participants with several rows', () => {
    expect(findRepeats(tableOf({ patient_id: ['P1', 'P2', 'P3', 'P4', 'NA', 'NA'], crp: [1, 2, 3, 4, 5, 6] }))).toBeNull();
    expect(findRepeats(tableOf({ patient_id: ['P1', 'P1', 'P2', 'P2'], crp: [1, 2, 3, 4] }))).toEqual({ column: 'patient_id', entries: 2, rows: 4 });
    expect(findRepeats(tableOf({ patient_id: ['P1', 'P2', 'P3', 'P4'], crp: [1, 2, 3, 4] }))).toBeNull();
    expect(findRepeats(tableOf({ pair: ['P1', 'P1', 'P2', 'P2'], crp: [1, 2, 3, 4] }))).toBeNull();
  });
});

it('recognizes a table with one row for each participant', () => {
  const id = ['P1', 'P2', 'P3', 'P4', 'P5'];
  expect(findParticipants(tableOf({ patient_id: id, age: [1, 2, 3, 4, 5] }))).toBe('patient_id');
  expect(findParticipants(tableOf({ patient_id: [...id.slice(1), 'P2'], age: [1, 2, 3, 4, 5] }))).toBeNull();
  expect(findParticipants(tableOf({ patient_id: [...id.slice(1), 'NA'], age: [1, 2, 3, 4, 5] }))).toBeNull();
  expect(findParticipants(tableOf({ gene: id, age: [1, 2, 3, 4, 5] }))).toBeNull();
});

describe('small counts', () => {
  const facts = tableOf({
    arm: [...Array(20).fill('A'), ...Array(10).fill('B')],
    variant: [...Array(18).fill('yes'), 'no', 'no', ...Array(10).fill('yes')],
    age: Array.from({ length: 30 }, (_, i) => 30 + i),
  });
  const smallOf = (display: Display, column = 'variant') => findSmallCounts(buildTableOne(facts, 'arm', [choice(column, display)]));

  it('are found in an entry, and in the rest that one row for "yes" does not show', () => {
    expect(smallOf('entries').counts).toEqual(['variant: no']);
    expect(smallOf('yes').counts).toEqual(['variant: yes']);
    expect(smallOf('mean-sd', 'age')).toEqual({ groups: [], counts: [], ranges: [] });
  });

  it('name small groups, and ranges, which show the value of one person', () => {
    expect(smallOf('median-range', 'age').ranges).toEqual(['age']);
    const limits = tableOf({ crp: ['<0.5', '<0.5', '<0.5'] });
    expect(findSmallCounts(buildTableOne(limits, null, [choice('crp', 'median-range')])).ranges).toEqual([]);
    const few = tableOf({ arm: ['A', 'A', 'B', 'B', 'B', 'B', 'B'], age: [1, 2, 3, 4, 5, 6, 7] });
    expect(findSmallCounts(buildTableOne(few, 'arm', [choice('age', 'mean-sd')])).groups).toEqual(['A']);
  });
});

describe('small values beside zeros and larger groups', () => {
  it.each<[string, number[][], NumberDisplay, string[]]>([
    ['the highest value', [[0, 0, 0, 0, 0, 0, 0, 0.0001]], 'median-range', ['0.00 (0.0000–0.0001)']],
    ['a quartile of one group', [[0, 0, 0, 0.0001, 0.0002], [0, 0, 0], [0, 0, 0, 0, 0, 0, 0.0001, 0.0002]], 'median-iqr',
      ['0.000000 (0.000000–0.000100)', '0.000000 (0.000000–0.000000)', '0.000000 (0.000000–0.000025)']],
    ['a small negative group', [[-0.003, -0.002, -0.001], [10, 20, 30], [-0.003, -0.002, -0.001, 10, 20, 30]], 'mean-sd',
      ['-0.002 (0.001)', '20.000 (10.000)', '9.999 (12.650)']],
    ['a group beside very large numbers', [[0.001, 0.002, 0.003], [1e10, 2e10, 3e10], [0.001, 0.002, 0.003, 1e10, 2e10, 3e10]], 'mean-sd',
      ['0.002 (0.001)', '20000000000.000 (10000000000.000)', '10000000000.001 (12649110640.673)']],
    ['quartiles on both sides of zero', [[-0.002, -0.001, 0.001, 0.002], [10, 20, 30, 40], [-0.002, -0.001, 0.001, 0.002, 10, 20, 30, 40]], 'median-iqr',
      ['0.000 (-0.001–0.001)', '25.000 (17.500–32.500)', '5.001 (0.001–22.500)']],
  ])('are not written as zero: %s', (_name, groups, display, texts) => expect(formatNumbers(groups, display)).toEqual(texts));

  it('get no decimals from rounding errors of the computer', () => {
    expect(formatNumbers([[0.1, 0.1, 0.1], [5, 6, 7], [0.1, 0.1, 0.1, 5, 6, 7]], 'mean-sd')[0]).toBe('0.1 (0.0)');
  });
});

it('reads 0, 1 and "<1" as measurements and not as codes', () => {
  const facts = tableOf({ arm: ['A', 'A', 'A', 'A', 'B', 'B', 'B', 'B'], crp: [0, 0, 1, '<1', 0, 1, '<1', '<1'] });
  expect(suggestionFor(facts, 'crp', 'arm').reason).not.toMatch(/codes|counted/);
});

it('explains missing values only when some are missing, and not for an entry called "Missing"', () => {
  const facts = tableOf({ sex: ['Female', 'Male', 'Missing'] });
  expect(buildTableOne(facts, null, [choice('sex', 'entries')]).notes).toEqual([]);
});

it('reads whole numbers with a limit as a measurement, also when the name could mean "patient"', () => {
  const facts = tableOf({ arm: ['A', 'A', 'A', 'A', 'B', 'B', 'B', 'B'], PT: [11, 12, 13, '<10', 11, 12, 13, '<10'] });
  expect(suggestionFor(facts, 'PT', 'arm').reason).not.toMatch(/names the participants/);
});
