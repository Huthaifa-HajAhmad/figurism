import type { EditorStyles, FigureAnnotation, GroupTest, SignificanceBracketAnnotation } from '@/lib/figures/types';
import { adjustPValues, mannWhitneyTest, oneWayAnova, tukeyTest, welchTest, type PCorrection, type TestProblem } from './group-tests';

/** A group that a bracket can stand on, with the values that the chart shows. */
export interface ComparedGroup {
  name: string;
  values: number[];
}

interface TestOptions {
  /** Why this table allows no test at all. */
  problem?: string;
  /** The categories of a bar chart whose bars belong to a second column of groups. */
  categories?: string[];
}

interface TestedBrackets {
  /** All annotations. A calculated bracket has its p-value as the label. */
  annotations: FigureAnnotation[];
  /** The test, the number of values, and which labels were not calculated. */
  notes: string[];
}

const NO_RESULT = 'n/a';

const TEST_NAMES: Record<GroupTest, string> = { welch: "Welch's t-test", 'mann-whitney': 'Mann-Whitney U test', anova: 'one-way ANOVA' };

const CORRECTION_NAMES: Record<Exclude<PCorrection, 'none'>, string> = { holm: 'Holm', bonferroni: 'Bonferroni', bh: 'Benjamini-Hochberg' };

/** Very small p-values are given as a limit, as journals ask for it. */
export const formatP = (p: number) => (p < 0.001 ? 'p < 0.001' : `p = ${p.toPrecision(3)}`);

const nameOf = ({ group1, group2 }: SignificanceBracketAnnotation) => `${group1} – ${group2}`;
/** The same for both directions, because every test here is two-sided. */
const pairOf = ({ group1, group2 }: SignificanceBracketAnnotation) => [group1, group2].sort().join('\n');
const onePerPair = (brackets: SignificanceBracketAnnotation[]) => [...new Map(brackets.map((bracket) => [pairOf(bracket), bracket])).values()];

/** The results of the brackets: a p-value or a reason for each pair, and the notes about the test. */
interface Results {
  pairs: Map<string, number | TestProblem>;
  notes: string[];
  /** The groups whose number of values the figure states. */
  used: ComparedGroup[];
}

/** "per group" stands for all groups of the figure, so a part of them is named. */
function describeCounts(groups: ComparedGroup[], shownCount: number): string {
  if (groups.length === 0) return '';
  const counts = groups.map(({ values }) => values.length);
  if (groups.length === shownCount && counts.every((count) => count === counts[0])) return `n = ${counts[0]} per group`;
  return `n = ${groups.map(({ name, values }) => `${values.length} (${name})`).join(', ')}`;
}

function describeCorrection(count: number, correction: PCorrection): string {
  if (count < 2) return '';
  return correction === 'none' ? `, p values not corrected for ${count} tests` : `, p values corrected for ${count} tests (${CORRECTION_NAMES[correction]})`;
}

type GroupsByName = Map<string, ComparedGroup>;

/** Tests every pair on its own, and then corrects the p-values for the number of pairs in the figure. */
function testPairs(brackets: SignificanceBracketAnnotation[], groups: GroupsByName, test: 'welch' | 'mann-whitney', correction: PCorrection): Results {
  const run = test === 'welch' ? welchTest : mannWhitneyTest;
  const results = onePerPair(brackets).map((bracket) => {
    const [a, b] = [groups.get(bracket.group1), groups.get(bracket.group2)];
    return { key: pairOf(bracket), result: a && b ? run(a.values, b.values) : { problem: 'a category holds several groups' } };
  });
  const solved = results.flatMap(({ key, result }) => ('problem' in result ? [] : [{ key, result }]));
  const corrected = adjustPValues(solved.map(({ result }) => result.p), correction);
  // Large groups use an approximation. The figure names the method, because the p-values differ a little.
  const methods = [...new Set(solved.flatMap(({ result }) => ('isExact' in result ? [result.isExact ? 'exact' : 'normal approximation'] : [])))];
  const usedNames = new Set(solved.flatMap(({ key }) => key.split('\n')));
  return {
    pairs: new Map<string, number | TestProblem>([...results.map(({ key, result }) => [key, result as TestProblem] as const), ...solved.map(({ key }, i) => [key, corrected[i]] as const)]),
    notes: solved.length > 0 ? [`${TEST_NAMES[test]}, two-sided${methods.length > 0 ? `, ${methods.join(' or ')}` : ''}${describeCorrection(solved.length, correction)}`] : [],
    used: [...groups.values()].filter(({ name }) => usedNames.has(name)),
  };
}

function testAll(brackets: SignificanceBracketAnnotation[], groups: GroupsByName): Results {
  const compared = [...groups.values()];
  const anova = oneWayAnova(compared.map(({ values }) => values));
  if ('problem' in anova) return refuse(brackets, `No ${TEST_NAMES.anova}: ${anova.problem}`);
  const pairs = brackets.map((bracket) => [pairOf(bracket), tukeyTest(groups.get(bracket.group1)!.values, groups.get(bracket.group2)!.values, anova)] as const);
  const [between, within] = anova.degrees;
  const pairCount = (compared.length * between) / 2;
  return {
    pairs: new Map(pairs),
    notes: [
      `One-way ANOVA: F(${between}, ${within}) = ${anova.f.toPrecision(3)}, ${formatP(anova.p)}`,
      ...(brackets.length > 0 ? [`Brackets: Tukey's HSD test${pairCount > 1 ? `, corrected for all ${pairCount} pairs` : ''}`] : []),
    ],
    used: compared,
  };
}

/** One reason for the whole figure, so the brackets need none of their own. */
const refuse = (brackets: SignificanceBracketAnnotation[], note: string): Results =>
  ({ pairs: new Map(brackets.map((bracket) => [pairOf(bracket), { problem: '' }])), notes: [note], used: [] });

function runTest(brackets: SignificanceBracketAnnotation[], groups: GroupsByName, styles: EditorStyles, { problem, categories = [] }: TestOptions): Results {
  const { groupTest: test, pCorrection = 'holm' } = styles;
  if (!test) return brackets.length > 0 ? refuse(brackets, 'No p value: no statistical test is chosen') : { pairs: new Map(), notes: [], used: [] };
  if (problem && (brackets.length > 0 || test === 'anova')) return refuse(brackets, `No ${TEST_NAMES[test]}: ${problem}`);
  if (test !== 'anova') return testPairs(brackets, groups, test, pCorrection);
  if (categories.length > 0) return refuse(brackets, 'No one-way ANOVA: categories with groups need a two-way ANOVA, which is not available here');
  return testAll(brackets, groups);
}

/**
 * Calculates the p-values of the brackets from the values in the figure. Only the choice of the test is stored and never
 * a result, so a p-value cannot stay behind when the table changes. The user always chooses the test.
 */
export function testBrackets(annotations: FigureAnnotation[] = [], groups: ComparedGroup[], styles: EditorStyles = {}, options: TestOptions = {}): TestedBrackets {
  const byName: GroupsByName = new Map(groups.map((group) => [group.name, group]));
  const places = new Set([...byName.keys(), ...(options.categories ?? [])]);
  const drawn = annotations.filter((annotation) => annotation.type === 'bracket').filter(({ group1, group2 }) => places.has(group1) && places.has(group2));
  const calculated = drawn.filter(({ isCalculated }) => isCalculated);
  const { pairs, notes, used } = runTest(calculated, byName, styles, options);

  // On a log axis, readers could expect a test of the logarithms. Ranks are the same for both.
  const usesPlainValues = used.length > 0 && styles.yScale === 'log' && styles.groupTest !== 'mann-whitney';
  const reasons = onePerPair(calculated).flatMap((bracket) => {
    const result = pairs.get(pairOf(bracket));
    return typeof result === 'object' && result.problem
      ? [`${TEST_NAMES[styles.groupTest!]}: no p value for ${nameOf(bracket)}, because ${result.problem}`]
      : [];
  });
  const typed = drawn.filter(({ isCalculated }) => !isCalculated).map((bracket) => `"${bracket.label}" (${nameOf(bracket)})`);
  return {
    annotations: annotations.map((annotation) => {
      if (annotation.type !== 'bracket' || !annotation.isCalculated) return annotation;
      const p = pairs.get(pairOf(annotation));
      return { ...annotation, label: typeof p === 'number' ? formatP(p) : NO_RESULT };
    }),
    notes: [...notes, usesPlainValues ? 'The test uses the values themselves, not their logarithms' : '', describeCounts(used, groups.length), ...reasons, typed.length > 0 ? `Typed by hand, not calculated: ${typed.join(', ')}` : ''].filter(Boolean),
  };
}
