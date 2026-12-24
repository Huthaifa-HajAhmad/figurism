import { describe, expect, it } from 'vitest';
import type { EditorStyles, FigureAnnotation } from '@/lib/figures/types';
import { testBrackets } from '../bracket-tests';
import type { ComparedGroup } from '../compared-groups';

const SUBJECTS = ['P1', 'P2', 'P3', 'P4', 'P5'];
const A: ComparedGroup = { name: 'A', values: [5.1, 4.9, 6.2, 5.8, 6.0], subjects: SUBJECTS };
const B: ComparedGroup = { name: 'B', values: [7.1, 6.8, 7.9, 8.4, 6.5], subjects: SUBJECTS };
const C: ComparedGroup = { name: 'C', values: [5.5, 6.1, 5.9, 6.6, 6.4], subjects: SUBJECTS };
const bracket = (group1: string, group2: string): FigureAnnotation =>
  ({ id: group1 + group2, type: 'bracket', group1, group2, yElevation: 30, label: '', isCalculated: true });
const run = (brackets: FigureAnnotation[], styles: EditorStyles, groups: ComparedGroup[]) => {
  const { annotations, notes } = testBrackets(brackets, groups, { testSubject: 'patient_id', ...styles });
  return { labels: annotations.map((annotation) => annotation.type === 'bracket' && annotation.label), notes };
};

/** Expected p-values from R 4.6.2: t.test and wilcox.test with paired = TRUE, and p.adjust. */
describe('paired tests above brackets', () => {
  it('name the test, the pairs and the column that connects them', () => {
    expect(run([bracket('A', 'B')], { groupTest: 'paired-t' }, [A, B])).toEqual({
      labels: ['p = 0.00722'], notes: ['Paired t-test, two-sided', 'n = 5 pairs, matched by "patient_id"'],
    });
    expect(run([bracket('A', 'B')], { groupTest: 'wilcoxon' }, [A, B])).toEqual({
      labels: ['p = 0.0625'], notes: ['Wilcoxon signed-rank test, two-sided, exact', 'n = 5 pairs, matched by "patient_id"'],
    });
  });

  it('find the pairs by the subject and not by the order of the rows', () => {
    const mixed = { ...B, values: [...B.values].reverse(), subjects: [...SUBJECTS].reverse() };
    expect(run([bracket('A', 'B')], { groupTest: 'paired-t' }, [A, mixed]).labels).toEqual(['p = 0.00722']);
  });

  it('are corrected for several pairs of groups', () => {
    const { labels, notes } = run([bracket('A', 'B'), bracket('A', 'C'), bracket('B', 'C')], { groupTest: 'paired-t' }, [A, B, C]);
    expect(labels).toEqual(['p = 0.0217', 'p = 0.115', 'p = 0.0530']);
    expect(notes[0]).toBe('Paired t-test, two-sided, p values corrected for 3 tests (Holm)');
  });

  it('say how many values have no partner', () => {
    const { labels, notes } = run([bracket('A', 'B')], { groupTest: 'paired-t' }, [A, { ...B, values: B.values.slice(0, 4), subjects: SUBJECTS.slice(0, 4) }]);
    expect(labels).toEqual(['p = 0.00180']);
    expect(notes[1]).toBe('n = 4 pairs, matched by "patient_id", 1 value without a partner is left out');
  });

  it('name the groups when their numbers of pairs differ', () => {
    const { notes } = run([bracket('A', 'B'), bracket('A', 'C')], { groupTest: 'paired-t' }, [A, B, { ...C, values: C.values.slice(1), subjects: SUBJECTS.slice(1) }]);
    expect(notes[1]).toBe('n = 5 pairs (A – B), 4 pairs (A – C), matched by "patient_id", up to 1 value without a partner is left out');
  });

  it('use no value of a subject that has several in one group', () => {
    const { labels, notes } = run([bracket('A', 'B')], { groupTest: 'paired-t' }, [{ ...A, subjects: ['P1', 'P1', 'P3', 'P4', 'P5'] }, B]);
    expect(labels).toEqual(['n/a']);
    expect(notes).toContain('Paired t-test: no p value for A – B, because a subject has several values in the same group');
  });

  it('say what is missing', () => {
    expect(run([bracket('A', 'B')], { groupTest: 'paired-t', testSubject: undefined }, [A, B])).toEqual({
      labels: ['n/a'], notes: ['No paired t-test: no column with the subjects is chosen'],
    });
    expect(run([bracket('A', 'B')], { groupTest: 'wilcoxon' }, [A, { ...B, subjects: ['Q1', 'Q2', 'Q3', 'Q4', 'Q5'] }]).notes)
      .toEqual(['Wilcoxon signed-rank test: no p value for A – B, because fewer than 2 subjects are in both groups']);
  });

  it('say on a log axis that the plain values are used, also for the ranks of the changes', () => {
    expect(run([bracket('A', 'B')], { groupTest: 'wilcoxon', yScale: 'log' }, [A, B]).notes).toContain('The test uses the values themselves, not their logarithms');
  });
});
