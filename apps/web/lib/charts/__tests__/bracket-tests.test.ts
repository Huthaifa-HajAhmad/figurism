import { describe, expect, it } from 'vitest';
import type { EditorStyles, FigureAnnotation } from '@/lib/figures/types';
import { testBrackets } from '../bracket-tests';
import type { ComparedGroup } from '../compared-groups';

const GROUPS: ComparedGroup[] = [
  { name: 'A', values: [5.1, 4.9, 6.2, 5.8, 6.0] }, { name: 'B', values: [7.1, 6.8, 7.9, 8.4, 6.5, 7.7] }, { name: 'C', values: [5.5, 6.1, 5.9, 6.6] },
];
let count = 0;
const bracket = (group1: string, group2: string, label?: string): FigureAnnotation =>
  ({ id: `b${(count += 1)}`, type: 'bracket', group1, group2, yElevation: 30, label: label ?? '', ...(label === undefined && { isCalculated: true }) });
const run = (brackets: FigureAnnotation[], styles: EditorStyles, groups = GROUPS, options = {}) => {
  const { annotations, notes } = testBrackets(brackets, groups, styles, options);
  return { labels: annotations.map((annotation) => annotation.type === 'bracket' && annotation.label), notes };
};

it('names the test, the number of values and the p-value', () => {
  expect(run([bracket('A', 'B')], { groupTest: 'welch' })).toEqual({
    labels: ['p = 0.00125'], notes: ["Welch's t-test, two-sided", 'n = 5 (A), 6 (B)'],
  });
  expect(run([bracket('B', 'C')], { groupTest: 'mann-whitney' })).toEqual({
    labels: ['p = 0.0190'], notes: ['Mann-Whitney U test, two-sided, exact', 'n = 6 (B), 4 (C)'],
  });
});

describe('several tests in one figure', () => {
  const all = [bracket('A', 'B'), bracket('A', 'C'), bracket('B', 'C')];

  it('are corrected with the method of Holm, and the figure says so', () => {
    const { labels, notes } = run(all, { groupTest: 'welch' });
    // R: p.adjust(c(0.00125420856527, 0.254642498324, 0.00614273956669), "holm")
    expect(labels).toEqual(['p = 0.00376', 'p = 0.255', 'p = 0.0123']);
    expect(notes[0]).toBe("Welch's t-test, two-sided, p values corrected for 3 tests (Holm)");
  });

  it('follow the choice of the user, and the figure also says when nothing is corrected', () => {
    expect(run(all, { groupTest: 'welch', pCorrection: 'bonferroni' }).notes[0]).toContain('corrected for 3 tests (Bonferroni)');
    const { labels, notes } = run(all, { groupTest: 'welch', pCorrection: 'none' });
    expect(labels[0]).toBe('p = 0.00125');
    expect(notes[0]).toBe("Welch's t-test, two-sided, p values not corrected for 3 tests");
  });

  it('count a comparison only once, also when it was added twice', () => {
    expect(run([bracket('A', 'B'), bracket('B', 'A')], { groupTest: 'welch' })).toEqual({
      labels: ['p = 0.00125', 'p = 0.00125'], notes: ["Welch's t-test, two-sided", 'n = 5 (A), 6 (B)'],
    });
  });

  it('do not count a bracket whose group is not in the figure', () => {
    expect(run([bracket('A', 'B'), bracket('A', 'Gone')], { groupTest: 'welch' })).toMatchObject({ notes: ["Welch's t-test, two-sided", 'n = 5 (A), 6 (B)'] });
  });
});

describe('one-way ANOVA', () => {
  it('compares all groups, and Tukey compares the pairs', () => {
    expect(run([bracket('A', 'B'), bracket('A', 'C')], { groupTest: 'anova' })).toEqual({
      labels: ['p = 0.00109', 'p = 0.572'],
      notes: ["One-way ANOVA: F(2, 12) = 12.9, p = 0.00102", "Brackets: Tukey's HSD test, corrected for all 3 pairs", 'n = 5 (A), 6 (B), 4 (C)'],
    });
  });

  it('stands in the figure also without a bracket', () => {
    expect(run([], { groupTest: 'anova' }).notes).toEqual(["One-way ANOVA: F(2, 12) = 12.9, p = 0.00102", 'n = 5 (A), 6 (B), 4 (C)']);
  });

  it('is not calculated for bars with two group columns', () => {
    expect(run([bracket('A', 'B')], { groupTest: 'anova' }, GROUPS, { categories: ['Day 1'] })).toEqual({
      labels: ['n/a'], notes: ['No one-way ANOVA: categories with groups need a two-way ANOVA, which is not available here'],
    });
  });
});

describe('a test that cannot be calculated', () => {
  it('gives no p-value and says why', () => {
    expect(run([bracket('A', 'D')], { groupTest: 'welch' }, [...GROUPS, { name: 'D', values: [3] }])).toEqual({
      labels: ['n/a'], notes: ["Welch's t-test: no p value for A – D, because a group has fewer than 2 values"],
    });
    expect(run([], { groupTest: 'anova' }, [{ name: 'A', values: [1] }, { name: 'B', values: [2] }]).notes)
      .toEqual(['No one-way ANOVA: every group has only one value']);
  });

  it('does not count for the correction', () => {
    const { labels, notes } = run([bracket('A', 'B'), bracket('A', 'D')], { groupTest: 'welch' }, [...GROUPS, { name: 'D', values: [3] }]);
    expect(labels).toEqual(['p = 0.00125', 'n/a']);
    expect(notes[0]).toBe("Welch's t-test, two-sided");
  });

  it('is refused when the table holds means, and when a whole category is compared', () => {
    expect(run([bracket('A', 'B')], { groupTest: 'welch' }, GROUPS, { problem: 'the table holds means, not single values' })).toEqual({
      labels: ['n/a'], notes: ["No Welch's t-test: the table holds means, not single values"],
    });
    expect(run([bracket('Day 1', 'A')], { groupTest: 'welch' }, GROUPS, { categories: ['Day 1'] })).toEqual({
      labels: ['n/a'], notes: ["Welch's t-test: no p value for Day 1 – A, because a category holds several groups"],
    });
  });

  it('says so when the test was switched off', () => {
    expect(run([bracket('A', 'B')], {})).toEqual({ labels: ['n/a'], notes: ['No p value: no statistical test is chosen'] });
  });
});

describe('labels typed by hand', () => {
  it('stay as they are and are marked, with and without a test', () => {
    expect(run([bracket('A', 'B', '***')], {})).toEqual({ labels: ['***'], notes: ['Typed by hand, not calculated: "***" (A – B)'] });
    const mixed = run([bracket('A', 'B', '***'), bracket('A', 'C')], { groupTest: 'welch' });
    expect(mixed.labels).toEqual(['***', 'p = 0.255']);
    expect(mixed.notes).toEqual(["Welch's t-test, two-sided", 'n = 5 (A), 4 (C)', 'Typed by hand, not calculated: "***" (A – B)']);
  });

  it('that are not drawn are not mentioned', () => {
    expect(run([bracket('A', 'Gone', '***')], {}).notes).toEqual([]);
  });
});

it('says the number of values once when it is the same in every group', () => {
  const groups = GROUPS.map(({ name, values }) => ({ name, values: values.slice(0, 4) }));
  expect(run([], { groupTest: 'anova' }, groups).notes[1]).toBe('n = 4 per group');
});

it('leaves a figure without brackets and without a test as it is', () => {
  expect(testBrackets(undefined, GROUPS, {})).toEqual({ annotations: [], notes: [] });
});

it('names the compared groups when the figure also shows others', () => {
  const groups = [GROUPS[0], { name: 'B', values: GROUPS[1].values.slice(0, 5) }, GROUPS[2]];
  expect(run([bracket('A', 'B')], { groupTest: 'welch' }, groups).notes[1]).toBe('n = 5 (A), 5 (B)');
  expect(run([bracket('A', 'B')], { groupTest: 'welch' }, groups.slice(0, 2)).notes[1]).toBe('n = 5 per group');
});

it('names both methods when only some groups are small enough for the exact one', () => {
  const many = (name: string, size: number) => ({ name, values: Array.from({ length: size }, (_, i) => i + name.charCodeAt(0) / 100) });
  const { notes } = run([bracket('A', 'B'), bracket('A', 'C')], { groupTest: 'mann-whitney' }, [many('A', 49), many('B', 49), many('C', 50)]);
  expect(notes[0]).toBe('Mann-Whitney U test, two-sided, exact or normal approximation, p values corrected for 2 tests (Holm)');
});

it('mentions no correction for the only pair of an ANOVA', () => {
  expect(run([bracket('A', 'B')], { groupTest: 'anova' }, GROUPS.slice(0, 2)).notes[1]).toBe("Brackets: Tukey's HSD test");
});

it('gives the reason for a missing p-value once for each pair', () => {
  const groups = [...GROUPS, { name: 'D', values: [3] }];
  expect(run([bracket('A', 'D'), bracket('D', 'A')], { groupTest: 'welch' }, groups).notes).toHaveLength(1);
});

it('says on a log axis that a test of means uses the plain values', () => {
  const note = 'The test uses the values themselves, not their logarithms';
  const compare = (groupTest: EditorStyles['groupTest']) => run([bracket('A', 'B')], { groupTest, yScale: 'log' });
  expect(compare('welch')).toMatchObject({ labels: ['p = 0.00125'], notes: expect.arrayContaining([note]) });
  expect(compare('anova').notes).toContain(note);
  // The order of the values is the same for their logarithms.
  expect(compare('mann-whitney').notes).not.toContain(note);
});
