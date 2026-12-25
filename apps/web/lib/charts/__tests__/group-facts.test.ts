import { describe, expect, it } from 'vitest';
import { readGroupFacts } from '../group-facts';

type Cells = [string | null, unknown, unknown?];
/** Rows with the group, the value, and the subject in the column of that name. */
const table = (cells: Cells[], subjectColumn = 'patient_id') =>
  cells.map(([arm, crp, subject]) => ({ arm, crp, ...(subject === undefined ? {} : { [subjectColumn]: subject }) }));
const facts = (rows: Record<string, unknown>[]) => readGroupFacts('box-plot', rows, { x: 'arm', y: 'crp' })!;

/** Each subject once in every group. */
const crossed = (groups: string[], subjects: unknown[], column?: string) =>
  table(groups.flatMap((name, g) => subjects.map((subject, i): Cells => [name, i * 1.5 + g, subject])), column);

describe('groups and values', () => {
  it('counts only the values that the chart draws, and the limits that it leaves out', () => {
    const { groups, limitCount } = facts(table([['A', 1], ['A', 3], ['A', ''], ['A', '<0.5'], ['B', 4], [null, 9], [null, '<0.5'], ['B', 'NA'], ['C', '<0.5']]));
    expect(groups.map(({ name, values }) => ({ name, values }))).toEqual([{ name: 'A', values: [1, 3] }, { name: 'B', values: [4] }]);
    expect(limitCount).toBe(2);
  });

  it('finds values that lie far from the others of their group', () => {
    const { groups } = facts(table([...[10, 11, 12, 13, 14, 95].map((v): Cells => ['A', v]), ...[10, 11, 12, 13, 14, 18].map((v): Cells => ['B', v])]));
    expect(groups.map(({ farValues }) => farValues)).toEqual([[95], []]);
  });

  it('calls no value far in a very small group or beside equal values', () => {
    const { groups } = facts(table([...[1, 2, 90].map((v): Cells => ['A', v]), ...[5, 5, 5, 5, 5, 6].map((v): Cells => ['B', v])]));
    expect(groups.map(({ farValues }) => farValues)).toEqual([[], []]);
  });

  it('names single bars when the bars have a second column of groups', () => {
    const rows = [['Day 1', 'WT', 1], ['Day 1', 'KO', 2], ['Day 2', 'WT', 3]].map(([day, type, y]) => ({ day, type, y }));
    const found = readGroupFacts('bar-chart', rows, { x: 'day', y: 'y', group: 'type' })!;
    expect(found.groups.map(({ name }) => name)).toEqual(['Day 1 (WT)', 'Day 1 (KO)', 'Day 2 (WT)']);
    expect(found.hasTwoGroupColumns).toBe(true);
  });

  it('reads one column in both roles as one column of groups, as the chart does', () => {
    const rows = [['before', 1], ['after', 2]].map(([arm, y]) => ({ arm, y }));
    const found = readGroupFacts('bar-chart', rows, { x: 'arm', y: 'y', group: 'arm' })!;
    expect(found.groups.map(({ name }) => name)).toEqual(['before', 'after']);
    expect(found).toMatchObject({ hasTwoGroupColumns: false, areTimePoints: true });
  });

  it('says when the table already holds means', () => {
    expect(readGroupFacts('bar-chart', [{ x: 'A', y: 1, sd: 0.2 }], { x: 'x', y: 'y', yError: 'sd' })!.holdsMeans).toBe(true);
  });

  it('gives nothing for charts that compare no groups, and without the columns', () => {
    expect(readGroupFacts('volcano-plot', [{ a: 1 }], {})).toBeNull();
    expect(readGroupFacts('box-plot', [{ a: 1 }], { x: 'a' })).toBeNull();
  });
});

describe('repeated subjects', () => {
  it('recognizes patients that were measured before and after', () => {
    expect(facts(crossed(['before', 'after'], ['P1', 'P2', 'P3'])).subjects).toEqual({
      column: 'patient_id', inAllGroups: 3, inSeveralGroups: 3, total: 3, repeatedInGroup: 0, example: 'P1', isCertain: true,
    });
  });

  it('is certain about identifiers that are not only counted from 1', () => {
    expect(facts(crossed(['Placebo', 'Drug'], ['P-017', 'P-033', 'P-041'])).subjects!.isCertain).toBe(true);
  });

  // Many laboratories number the animals of every group from 1, so "M1" can be two different mice.
  it.each([[['M1', 'M2', 'M3']], [[1, 2, 3]], [['mouse 03', 'mouse 01', 'mouse 02']], [[1, 2, 4, 5]], [[0, 1, 2]], [['A', 'B', 'C']]])('is not certain when %j can be a new count in every group', (names) => {
    expect(facts(crossed(['Control', 'Drug'], names, 'mouse')).subjects!.isCertain).toBe(false);
  });

  it('is not certain about columns that can name something else', () => {
    expect(facts(crossed(['Placebo', 'Drug'], ['x17', 'x33', 'x41'], 'sample')).subjects).toMatchObject({ column: 'sample', isCertain: false });
  });

  it('looks at the values when no name helps: the same names once in every group', () => {
    expect(facts(crossed(['Placebo', 'Drug'], ['BRCA1', 'TP53', 'EGFR'], 'target')).subjects).toMatchObject({ column: 'target', isCertain: false });
    // Not in every group, so this is an ordinary property.
    expect(facts(table([['A', 1, 'north'], ['A', 2, 'south'], ['B', 3, 'north'], ['B', 4, 'west']], 'region')).subjects).toBeNull();
    // Numbers are measurements, not names.
    expect(facts(crossed(['Placebo', 'Drug'], [1.5, 2.5, 3.5], 'dose')).subjects).toBeNull();
  });

  it('counts subjects that are missing in a group', () => {
    const rows = table([['before', 1, 'P1'], ['before', 2, 'P2'], ['before', 3, 'P3'], ['after', 4, 'P1'], ['after', 5, 'P2'], ['after', '', 'P3']]);
    expect(facts(rows).subjects).toMatchObject({ inAllGroups: 2, inSeveralGroups: 2, total: 3 });
  });

  it('counts subjects with several values in one group', () => {
    const rows = table([['A', 1, 'P1'], ['A', 2, 'P1'], ['A', 3, 'P2'], ['B', 4, 'P3'], ['B', 5, 'P4']]);
    expect(facts(rows).subjects).toMatchObject({ repeatedInGroup: 1, inSeveralGroups: 0 });
  });

  it('keeps the column of subjects that all appear once', () => {
    expect(facts(table([['A', 1, 'P1'], ['A', 2, 'P2'], ['B', 4, 'P3']])).subjects).toMatchObject({ column: 'patient_id', inSeveralGroups: 0, repeatedInGroup: 0 });
  });

  it.each(['pt_id', 'subj_id', 'case_id', 'cell_line', 'clone'])('recognizes numbers in "%s"', (column) => {
    expect(facts(crossed(['Placebo', 'Drug'], [101, 102, 103], column)).subjects?.column).toBe(column);
  });

  it('does not take a number of cases for a list of names', () => {
    expect(facts(crossed(['Placebo', 'Drug'], [101, 102, 103], 'cases')).subjects).toBeNull();
  });

  it('prefers the patient over the sample', () => {
    const rows = crossed(['before', 'after'], ['P1', 'P2', 'P3']).map((row, i) => ({ sample_id: `S${i}`, ...row }));
    expect(facts(rows).subjects!.column).toBe('patient_id');
  });
});

it('recognizes groups that are points in time', () => {
  const isTimeline = (names: string[]) => facts(table(names.map((name): Cells => [name, 1]))).areTimePoints;
  expect(isTimeline(['before', 'after'])).toBe(true);
  expect(isTimeline(['Baseline', 'Week 4', 'week_12'])).toBe(true);
  expect(isTimeline(['pre-treatment', 'post-treatment'])).toBe(true);
  expect(isTimeline(['Control', 'Drug'])).toBe(false);
  // Tumour stages, and a state of a person.
  expect(isTimeline(['T1', 'T2'])).toBe(false);
  expect(isTimeline(['premenopausal', 'postmenopausal'])).toBe(false);
});

describe('numbers under a name of subjects', () => {
  const inBoth = (subjects: unknown[], column: string, groups = ['Control', 'Drug']) => facts(crossed(groups, subjects, column)).subjects;

  it('reads "PT" with decimals as the prothrombin time, and not as patients', () => {
    expect(inBoth([11.2, 12.1, 13.4], 'PT')).toBeNull();
    expect(inBoth([11.2, 12.1, 13.4], 'PT', ['before', 'after'])).toBeNull();
  });

  it('asks about whole numbers in "PT", which can be seconds or patients', () => {
    expect(inBoth([11, 12, 14], 'PT')).toMatchObject({ column: 'PT', isCertain: false });
    expect(inBoth([11, 12, 14], 'PT', ['before', 'after'])).toMatchObject({ isCertain: false });
    expect(inBoth(['P11', 'P12', 'P14'], 'pt')).toMatchObject({ isCertain: true });
  });

  it.each(['patients', 'mice', 'animals'])('reads numbers in "%s" as a count', (column) => {
    expect(inBoth([10, 12, 15], column)).toBeNull();
    expect(inBoth(['K10', 'K12', 'K15'], column)).toMatchObject({ column, isCertain: true });
  });

  it('still finds the subjects beside such a column', () => {
    const rows = crossed(['Control', 'Drug'], ['K10', 'K12', 'K15'], 'mouse_id').map((row, i) => ({ PT: 11.5 + (i % 3), patients: 10 + (i % 3), ...row }));
    expect(facts(rows).subjects).toMatchObject({ column: 'mouse_id', isCertain: true });
  });
});

describe('the subject that stands for the others', () => {
  it('is in every group when there is one', () => {
    const rows = crossed(['Baseline', 'Week 4', 'Week 12'], ['P01', 'P02', 'P03', 'P04', 'P05']).filter(({ arm, ...row }) => !(arm === 'Week 12' && Object.values(row).includes('P01')));
    expect(facts(rows).subjects).toMatchObject({ inAllGroups: 4, example: 'P02' });
  });
});

it('asks when each sex has its own count of animals', () => {
  expect(facts(crossed(['Control', 'Drug'], ['M1', 'M2', 'M3', 'F1', 'F2', 'F3'], 'mouse')).subjects).toMatchObject({ isCertain: false });
  expect(facts(crossed(['Control', 'Drug'], ['M101', 'M102', 'F203', 'F204'], 'mouse')).subjects).toMatchObject({ isCertain: true });
});

it.each(['replicates', 'patient_ids'])('reads "%s" with a count from 1 as names', (column) => {
  expect(facts(crossed(['Control', 'Drug'], [1, 2, 3, 4, 5], column)).subjects).toMatchObject({ column, isCertain: false });
});
