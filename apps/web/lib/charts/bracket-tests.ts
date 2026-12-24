import type { EditorStyles, FigureAnnotation, GroupTest, SignificanceBracketAnnotation } from '@/lib/figures/types';
import { pairValues, type ComparedGroup } from './compared-groups';
import { adjustPValues, mannWhitneyTest, oneWayAnova, tukeyTest, welchTest, type PCorrection, type TestProblem } from './group-tests';
import { pairedTTest, wilcoxonTest } from './paired-tests';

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

export const TEST_NAMES: Record<GroupTest, string> = { welch: "Welch's t-test", 'mann-whitney': 'Mann-Whitney U test', anova: 'one-way ANOVA', 'paired-t': 'paired t-test', wilcoxon: 'Wilcoxon signed-rank test' };
const atStart = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);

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
  /** The number of values or pairs. Empty when nothing was tested. */
  counts: string;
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

interface PairResult {
  p: number;
  /** Only tests of ranks can use an approximation. */
  isExact?: boolean;
  /** Only for paired tests: the subjects in both groups, and the values that have no partner. */
  pairCount?: number;
  leftOut?: number;
}

type PairTest = Exclude<GroupTest, 'anova'>;
export const isPairedTest = (test?: GroupTest) => test === 'paired-t' || test === 'wilcoxon';

function testSubjects(run: typeof pairedTTest | typeof wilcoxonTest, a: ComparedGroup, b: ComparedGroup): PairResult | TestProblem {
  const { first, second, repeated } = pairValues(a, b);
  if (repeated > 0) return { problem: 'a subject has several values in the same group' };
  const result = run(first, second);
  return 'problem' in result ? result : { ...result, pairCount: first.length, leftOut: a.values.length + b.values.length - 2 * first.length };
}

const PAIR_TESTS: Record<PairTest, (a: ComparedGroup, b: ComparedGroup) => PairResult | TestProblem> = {
  welch: (a, b) => welchTest(a.values, b.values),
  'mann-whitney': (a, b) => mannWhitneyTest(a.values, b.values),
  'paired-t': (a, b) => testSubjects(pairedTTest, a, b),
  wilcoxon: (a, b) => testSubjects(wilcoxonTest, a, b),
};

interface SolvedPair { bracket: SignificanceBracketAnnotation; result: PairResult }

function describePairs(solved: SolvedPair[], subjectColumn: string): string {
  if (solved.length === 0) return '';
  const counts = solved.map(({ result }) => result.pairCount!);
  const pairs = counts.every((count) => count === counts[0]) ? `${counts[0]} pairs` : solved.map(({ bracket }, i) => `${counts[i]} pairs (${nameOf(bracket)})`).join(', ');
  const leftOut = Math.max(...solved.map(({ result }) => result.leftOut!));
  const most = solved.length > 1 && solved.some(({ result }) => result.leftOut !== leftOut) ? 'up to ' : '';
  return `n = ${pairs}, matched by "${subjectColumn}"${leftOut > 0 ? `, ${most}${leftOut} ${leftOut === 1 ? 'value without a partner is' : 'values without a partner are'} left out` : ''}`;
}

/** Tests every pair on its own, and then corrects the p-values for the number of pairs in the figure. */
function testPairs(brackets: SignificanceBracketAnnotation[], groups: GroupsByName, test: PairTest, { pCorrection = 'holm', testSubject = '' }: EditorStyles): Results {
  const results = onePerPair(brackets).map((bracket) => {
    const [a, b] = [groups.get(bracket.group1), groups.get(bracket.group2)];
    return { bracket, result: a && b ? PAIR_TESTS[test](a, b) : { problem: 'a category holds several groups' } };
  });
  const solved = results.flatMap(({ bracket, result }) => ('problem' in result ? [] : [{ bracket, result }]));
  const corrected = adjustPValues(solved.map(({ result }) => result.p), pCorrection);
  // Large groups use an approximation. The figure names the method, because the p-values differ a little.
  const methods = [...new Set(solved.flatMap(({ result }) => (result.isExact === undefined ? [] : [result.isExact ? 'exact' : 'normal approximation'])))];
  const usedNames = new Set(solved.flatMap(({ bracket }) => [bracket.group1, bracket.group2]));
  return {
    pairs: new Map<string, number | TestProblem>([
      ...results.map(({ bracket, result }) => [pairOf(bracket), result as TestProblem] as const),
      ...solved.map(({ bracket }, i) => [pairOf(bracket), corrected[i]] as const),
    ]),
    notes: solved.length > 0 ? [`${atStart(TEST_NAMES[test])}, two-sided${methods.length > 0 ? `, ${methods.join(' or ')}` : ''}${describeCorrection(solved.length, pCorrection)}`] : [],
    counts: isPairedTest(test) ? describePairs(solved, testSubject) : describeCounts([...groups.values()].filter(({ name }) => usedNames.has(name)), groups.size),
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
    counts: describeCounts(compared, groups.size),
  };
}

/** One reason for the whole figure, so the brackets need none of their own. */
const refuse = (brackets: SignificanceBracketAnnotation[], note: string): Results =>
  ({ pairs: new Map(brackets.map((bracket) => [pairOf(bracket), { problem: '' }])), notes: [note], counts: '' });

function runTest(brackets: SignificanceBracketAnnotation[], groups: GroupsByName, styles: EditorStyles, { problem, categories = [] }: TestOptions): Results {
  const { groupTest: test, testSubject } = styles;
  if (!test) return brackets.length > 0 ? refuse(brackets, 'No p value: no statistical test is chosen') : { pairs: new Map(), notes: [], counts: '' };
  if (problem && (brackets.length > 0 || test === 'anova')) return refuse(brackets, `No ${TEST_NAMES[test]}: ${problem}`);
  if (isPairedTest(test) && !testSubject && brackets.length > 0) return refuse(brackets, `No ${TEST_NAMES[test]}: no column with the subjects is chosen`);
  if (test !== 'anova') return testPairs(brackets, groups, test, styles);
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
  const { pairs, notes, counts } = runTest(calculated, byName, styles, options);

  // On a log axis, readers could expect a test of the logarithms. The ranks of the values are the same for both, but not the ranks of their changes.
  const usesPlainValues = counts !== '' && styles.yScale === 'log' && styles.groupTest !== 'mann-whitney';
  const reasons = onePerPair(calculated).flatMap((bracket) => {
    const result = pairs.get(pairOf(bracket));
    return typeof result === 'object' && result.problem
      ? [`${atStart(TEST_NAMES[styles.groupTest!])}: no p value for ${nameOf(bracket)}, because ${result.problem}`]
      : [];
  });
  const typed = drawn.filter(({ isCalculated }) => !isCalculated).map((bracket) => `"${bracket.label}" (${nameOf(bracket)})`);
  return {
    annotations: annotations.map((annotation) => {
      if (annotation.type !== 'bracket' || !annotation.isCalculated) return annotation;
      const p = pairs.get(pairOf(annotation));
      return { ...annotation, label: typeof p === 'number' ? formatP(p) : NO_RESULT };
    }),
    notes: [...notes, usesPlainValues ? 'The test uses the values themselves, not their logarithms' : '', counts, ...reasons, typed.length > 0 ? `Typed by hand, not calculated: ${typed.join(', ')}` : ''].filter(Boolean),
  };
}
