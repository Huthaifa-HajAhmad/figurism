import { describe, expect, it } from 'vitest';
import { pairValues, readComparedGroups } from '../compared-groups';
import type { Row } from '../values';
import { readGroupFacts } from '../group-facts';
import { suggestTest } from '../suggest-test';

const suggest = (rows: Row[], mappings: Record<string, string> = { x: 'arm', y: 'crp' }, chart = 'box-plot') => suggestTest(readGroupFacts(chart, rows, mappings)!);
/** One row for each value of each group. */
const groups = (values: Record<string, unknown[]>): Row[] => Object.entries(values).flatMap(([arm, list]) => list.map((crp) => ({ arm, crp })));
const withSubjects = (rows: Row[], subjects: unknown[], column = 'patient_id'): Row[] => rows.map((row, i) => ({ ...row, [column]: subjects[i % subjects.length] }));
const tests = (suggestion: ReturnType<typeof suggest>) => suggestion?.choices.map(({ test }) => test);

const FIVE = [12.1, 9.8, 15.2, 11.4, 13.9];
const SIX = [14.1, 10.2, 16.9, 13.4, 15.0, 12.2];

describe('separate groups', () => {
  it("suggests Welch's t-test for two groups, with the number of values", () => {
    const suggestion = suggest(groups({ Placebo: FIVE, Drug: SIX }))!;
    expect(tests(suggestion)).toEqual(['welch']);
    expect(suggestion.reason).toBe('You compare the means of 2 separate groups with 5 and 6 values.');
    expect(suggestion.question).toBeUndefined();
    expect(suggestion.unknown).toContain('cannot know');
  });

  it('suggests an ANOVA for three groups', () => {
    const suggestion = suggest(groups({ A: FIVE, B: SIX, C: FIVE }))!;
    expect(tests(suggestion)).toEqual(['anova']);
    expect(suggestion.reason).toContain('3 separate groups with 5, 6 and 5 values');
  });

  it('says that every patient appears once', () => {
    const rows = groups({ Placebo: FIVE, Drug: SIX }).map((row, i) => ({ ...row, patient_id: `P${i}` }));
    expect(suggest(rows)!.reason).toContain('Every entry in "patient_id" appears only once.');
  });

  it('asks what to compare when a value lies far away, and does not decide itself', () => {
    const suggestion = suggest(groups({ Placebo: [10, 11, 12, 13, 14, 95], Drug: SIX }))!;
    expect(suggestion.question).toBe('Do you want to compare the means or the order of the values?');
    expect(suggestion.reason).toContain('In "Placebo", 1 of 6 values lies far from the others (95)');
    expect(tests(suggestion)).toEqual(['welch', 'mann-whitney']);
  });

  it('offers no ranks for groups that are too small for them', () => {
    expect(tests(suggest(groups({ Placebo: [10, 11, 12, 13, 14, 95], Drug: [1, 2, 3] })))).toEqual(['welch']);
  });

  it('asks when three groups have a very different spread, because the ANOVA needs a similar one', () => {
    const suggestion = suggest(groups({ A: [10, 10.1, 10.2, 9.9], B: [5, 15, 25, 12], C: [10, 11, 12, 13] }))!;
    expect(suggestion.question).toBeTruthy();
    expect(tests(suggestion)).toEqual(['welch', 'anova']);
  });

  it('does not suggest an ANOVA for bars with two columns of groups', () => {
    const rows = ['Day 1', 'Day 2'].flatMap((day) => ['WT', 'KO'].flatMap((type) => FIVE.map((y) => ({ day, type, y }))));
    const suggestion = suggest(rows, { x: 'day', y: 'y', group: 'type' }, 'bar-chart')!;
    expect(tests(suggestion)).toEqual(['welch']);
    expect(suggestion.reason).toContain('two-way ANOVA');
  });

  it('gives the same suggestion for a violin plot', () => {
    expect(tests(suggest(groups({ A: FIVE, B: SIX }), { group: 'arm', value: 'crp' }, 'violin-plot'))).toEqual(['welch']);
  });
});

describe('the same subjects in several groups', () => {
  const before = groups({ before: FIVE, after: [10.4, 9.1, 12.9, 11.9, 11.2] });

  it('suggests a paired test and remembers the column', () => {
    const suggestion = suggest(withSubjects(before, ['P1', 'P2', 'P3', 'P4', 'P5']))!;
    expect(suggestion.choices).toEqual([{ test: 'paired-t', subjectColumn: 'patient_id' }]);
    expect(suggestion.reason).toBe('The same 5 entries of "patient_id" (such as "P1") are in both groups, so each has 2 values that belong together.');
  });

  it('counts the patients that the test cannot use', () => {
    const rows = withSubjects(before, ['P1', 'P2', 'P3', 'P4', 'P5']).slice(0, -1);
    expect(suggest(rows)!.reason).toContain('1 of 5 is not in every group, and the test leaves out the values without a partner.');
  });

  it('asks when the numbers can start again in every group', () => {
    const suggestion = suggest(withSubjects(groups({ Control: FIVE, Drug: FIVE.map((v) => v + 1) }), [1, 2, 3, 4, 5], 'mouse'))!;
    expect(suggestion.question).toBe('Is "1" the same subject in every group?');
    expect(suggestion.choices).toEqual([{ test: 'paired-t', subjectColumn: 'mouse', answer: 'Yes' }, { test: 'welch', answer: 'No' }]);
  });

  it('compares each pair of three time points with a paired test', () => {
    const rows = withSubjects(groups({ 'week 0': FIVE, 'week 4': FIVE.map((v) => v - 1), 'week 8': FIVE.map((v) => v - 2) }), ['P1', 'P2', 'P3', 'P4', 'P5']);
    expect(tests(suggest(rows))).toEqual(['paired-t']);
  });

  it('asks about ranks when one difference is far from the others', () => {
    const rows = withSubjects(groups({ before: [1, 2, 3, 4, 5, 6, 7], after: [2, 3.1, 4.2, 4.9, 6, 7.1, 60] }), ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7']);
    expect(tests(suggest(rows))).toEqual(['paired-t', 'wilcoxon']);
  });

  it('warns and suggests nothing when only a few subjects are in both groups', () => {
    const rows = groups({ Placebo: FIVE, Drug: SIX }).map((row, i) => ({ ...row, patient_id: `P-${i === 5 ? 0 : i}7` }));
    const suggestion = suggest(rows)!;
    expect(suggestion.choices).toEqual([]);
    expect(suggestion.reason).toContain('1 of 10 entries of "patient_id" is in more than one group, but only 1 in every group.');
  });

  it('warns about several values of one subject in a group', () => {
    const rows = withSubjects(groups({ Placebo: FIVE }), ['P1', 'P1', 'P2', 'P2', 'P3']).concat(withSubjects(groups({ Drug: SIX }), ['P4', 'P5', 'P6', 'P7', 'P8', 'P9']));
    const suggestion = suggest(rows)!;
    expect(suggestion.choices).toEqual([]);
    expect(suggestion.reason).toContain('2 entries of "patient_id" have several values in the same group');
  });

  it('asks about points in time without a column for the subject', () => {
    const suggestion = suggest(before)!;
    expect(suggestion.question).toBe('Were the same subjects measured each time?');
    expect(suggestion.choices).toEqual([{ test: 'welch', answer: 'No' }]);
    expect(suggestion.unknown).toContain('add a column');
  });

  it('does not take a new code for each tube as a sign of separate subjects', () => {
    const rows = before.map((row, i) => ({ ...row, sample_id: `S${i}` }));
    expect(suggest(rows)!.question).toBe('Were the same subjects measured each time?');
    const separate = suggest(groups({ Control: FIVE, Drug: SIX }).map((row, i) => ({ ...row, sample_id: `S${i}` })))!;
    expect(separate.reason).not.toContain('sample_id');
    // The tubes are all different, but the pairs are not.
    expect(suggest(withSubjects(rows, ['a7', 'b2', 'c9', 'd4', 'e1'], 'pair'))!.question).toBe('Is "a7" the same subject in every group?');
  });

  it('asks about animals at several points in time, because each time can have its own animals', () => {
    const rows = withSubjects(groups({ 'Day 1': FIVE, 'Day 7': FIVE.map((v) => v + 1) }), [1, 2, 3, 4, 5], 'mouse');
    expect(suggest(rows)!.question).toBe('Is "1" the same subject in every group?');
  });

  it('asks about an unclear column also when many of its entries are missing later', () => {
    const visits = { Baseline: 10, 'Week 4': 8, 'Week 12': 4 };
    const rows = (column: string) => Object.entries(visits).flatMap(([arm, count]) => Array.from({ length: count }, (_, i) => ({ arm, crp: 5 + ((i * 7) % 10), [column]: `P${i + 1}` })));
    const unclear = suggest(rows('id'))!;
    expect(unclear.question).toBe('Is "P1" the same subject in every group?');
    expect(unclear.choices).toEqual([{ test: 'anova', answer: 'No' }]);
    expect(unclear.unknown).toContain('not independent');
    const certain = suggest(rows('patient_id'))!;
    expect(certain.choices).toEqual([]);
    expect(certain.reason).toContain('8 of 10 entries of "patient_id" are in more than one group, but only 4 in every group.');
  });

  it('offers no paired test for a single pair', () => {
    const rows = [{ arm: 'A', crp: 10, sample: 'S1' }, { arm: 'A', crp: 12, sample: '' }, { arm: 'B', crp: 15, sample: 'S1' }, { arm: 'B', crp: 18, sample: 'S2' }];
    expect(tests(suggest(rows))).toEqual(['welch']);
  });

  it('writes several far changes in the plural', () => {
    const rows = withSubjects(groups({ before: [1, 2, 3, 4, 5, 6, 7], after: [2, 3.1, 4.2, 4.9, 6, 7.1, 60], followup: [3.2, 4, 5.1, 6, 7.2, 8, 9.1] }), ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7']);
    expect(suggest(rows)!.reason).toContain('2 of the changes lie far from the others, which moves a mean strongly.');
  });

  it('suggests nothing for repeated subjects in bars with two columns of groups', () => {
    const rows = ['Day 1', 'Day 2'].flatMap((day) => ['WT', 'KO'].flatMap((type) => FIVE.map((y, i) => ({ day, type, y, patient_id: `${type}-${i + 11}` }))));
    expect(suggest(rows, { x: 'day', y: 'y', group: 'type' }, 'bar-chart')!.choices).toEqual([]);
  });
});

describe('tables without a fitting test', () => {
  it.each([
    [groups({ A: FIVE }), null],
    [groups({ A: [1], B: [2] }), 'one value'],
    [groups({ A: FIVE, B: [2] }), '"B" has only one value'],
    [groups({ A: FIVE, B: ['<0.5', '<0.5', ...FIVE] }), '2 values are limits'],
    // The chart leaves the whole group out, so the limits are the reason why it is missing.
    [groups({ Control: ['<0.5', '<0.5', '<0.5'], Low: FIVE, High: SIX }), '3 values are limits'],
    [groups({ Control: ['<0.5', '<0.5', '<0.5'], Drug: FIVE }), '3 values are limits'],
  ])('says why (%#)', (rows, reason) => {
    const suggestion = suggest(rows);
    if (reason === null) return expect(suggestion).toBeNull();
    expect(suggestion!.choices).toEqual([]);
    expect(suggestion!.reason).toContain(reason);
  });

  it('suggests nothing for means', () => {
    expect(suggest([{ x: 'A', y: 1, sd: 1 }, { x: 'B', y: 2, sd: 1 }], { x: 'x', y: 'y', yError: 'sd' }, 'bar-chart')).toMatchObject({ choices: [] });
  });
});

describe('a test that the user already chose', () => {
  const paired = withSubjects(groups({ before: FIVE, after: FIVE.map((v) => v + 1) }), ['P1', 'P2', 'P3', 'P4', 'P5']);
  const check = (rows: Row[], chosen: Parameters<typeof suggestTest>[1]) => suggestTest(readGroupFacts('box-plot', rows, { x: 'arm', y: 'crp' })!, chosen);

  it('is left alone, also when the app would suggest another one', () => {
    expect(check(groups({ A: FIVE, B: SIX }), 'mann-whitney')).toBeNull();
    expect(check(groups({ A: [10, 11, 12, 13, 14, 95], B: SIX }), 'welch')).toBeNull();
    expect(check(paired, 'wilcoxon')).toBeNull();
  });

  it('gets a warning when it takes repeated subjects for separate ones', () => {
    expect(tests(check(paired, 'welch'))).toEqual(['paired-t']);
  });
});

describe('columns that only look like repeated subjects', () => {
  const twoGroups = groups({ Control: FIVE, Drug: FIVE });

  it('asks about numbered replicates also when bars have two columns of groups', () => {
    const rows = ['Day 1', 'Day 2'].flatMap((day) => ['WT', 'KO'].flatMap((type) => FIVE.map((crp, i) => ({ day, type, crp, replicate: i + 1 }))));
    const suggestion = suggest(rows, { x: 'day', group: 'type', y: 'crp' }, 'bar-chart')!;
    expect(suggestion.question).toBe('Is "1" the same subject in every group?');
    expect(tests(suggestion)).toEqual(['welch']);
    expect(suggestion.unknown).toContain('mixed model');
  });

  it.each([[['18-39 years', '40-59 years']], [['10 mg/day', '50 mg/day']], [['<60 years', '60+ years']]])('takes %s for separate people with their own count', ([first, second]) => {
    const suggestion = suggest(withSubjects(groups({ [first]: FIVE, [second]: FIVE }), [1, 2, 3, 4, 5]))!;
    expect(suggestion.question).toBe('Is "1" the same subject in every group?');
    expect(suggest(groups({ [first]: FIVE, [second]: SIX }))!.question).toBeUndefined();
  });

  it('believes a column of different patients more than a replicate', () => {
    const rows = withSubjects(twoGroups, [1, 2, 3, 4, 5], 'replicate').map((row, i) => ({ ...row, patient_id: `P${i}` }));
    expect(suggest(rows)!.question).toBeUndefined();
    expect(tests(suggest(rows))).toEqual(['welch']);
  });

  it('names an entry that really has several values in one group', () => {
    const rows = ['S1', 'S2', 'S2', 'S1', 'S3', 'S4'].map((sample, i) => ({ arm: i < 3 ? 'A' : 'B', crp: 10 + i, sample }));
    expect(suggest(rows)!.reason).toContain('such as "S2"');
  });

  it('asks about counted animals when the first one is missing', () => {
    expect(suggest(withSubjects(groups({ Control: [10, 12, 15, 11], Drug: [14, 12, 9, 13] }), ['M2', 'M3', 'M4', 'M5'], 'mouse'))!.question).toBe('Is "M2" the same subject in every group?');
  });
});

describe('a missing value or a limit between numbers', () => {
  const rows = groups({ Control: [5, 6, 7, 8], Drug: [6, 8, 9, 11] });

  it.each([
    ['PT', [11.2, 12.1, 13.4, 'NA']], ['PT', [11.2, 12.1, 13.4, '<10']], ['PT', [11, 12, 13, '<10']],
    ['patients', [10, 12, 15, 'NA']], ['mice', [10, 12, 14, '<10']],
  ])('does not make "%s" with %j a list of subjects', (column, values) => {
    expect(tests(suggest(withSubjects(rows, values, column)))).toEqual(['welch']);
  });

  it('still leads to a question when whole numbers can be patients', () => {
    expect(suggest(withSubjects(rows, [11, 12, 13, 'NA'], 'PT'))!.question).toBeDefined();
  });

  it('is nobody, so it makes no pair', () => {
    const [a, b] = readComparedGroups(withSubjects(rows, ['P11', 'P27', 'NA', 'P45']), { names: ['arm'], value: 'crp' }, 'patient_id');
    expect(pairValues(a, b).first).toHaveLength(3);
  });
});
