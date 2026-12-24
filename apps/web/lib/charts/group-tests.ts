import { ascending, group, mean, range, sum } from 'd3';
import { fTail, normalTail, studentizedRangeTail, tTail } from './distributions';

/** Tests for independent groups. Every result is checked against R (t.test, wilcox.test, aov, TukeyHSD, p.adjust). */

/** Why a test has no result for these values. */
export interface TestProblem {
  problem: string;
}

/** The mean and the sum of the squared distances from it. */
export function describeSpread(values: number[]): { average: number; squares: number } {
  const average = mean(values)!;
  return { average, squares: sum(values, (value) => (value - average) ** 2) };
}

/** Rounding in the computer gives equal values a tiny spread. R uses the same limit in t.test. */
export const isConstant = (standardError: number, averages: number[]) => standardError < 10 * Number.EPSILON * Math.max(...averages.map(Math.abs)) || standardError === 0;

const TOO_FEW: TestProblem = { problem: 'a group has fewer than 2 values' };
/** The tests square the values, and a computer cannot hold numbers above about 1e308. */
const TOO_LARGE: TestProblem = { problem: 'the values are too large' };

/** Compares the means of two groups. The groups can have a different spread. */
export function welchTest(a: number[], b: number[]): { t: number; degrees: number; p: number } | TestProblem {
  if (a.length < 2 || b.length < 2) return TOO_FEW;
  const [first, second] = [a, b].map((values) => {
    const { average, squares } = describeSpread(values);
    return { average, error: squares / (values.length - 1) / values.length, n: values.length };
  });
  const error = first.error + second.error;
  if (!Number.isFinite(error)) return TOO_LARGE;
  if (isConstant(Math.sqrt(error), [first.average, second.average])) return { problem: 'the values in both groups do not vary' };
  const t = (first.average - second.average) / Math.sqrt(error);
  // The formula uses only the share of each group, so the unit of the values does not matter.
  const degrees = 1 / ((first.error / error) ** 2 / (first.n - 1) + (second.error / error) ** 2 / (second.n - 1));
  return { t, degrees, p: tTail(t, degrees) };
}

/** The place of each value in the order of all values. Equal values share the mean of their places. */
export function rankValues(values: number[]): { ranks: number[]; ties: number[] } {
  const rankOf = new Map<number, number>();
  const ties: number[] = [];
  let before = 0;
  for (const [value, equal] of [...group(values, (value) => value)].sort(([x], [y]) => ascending(x, y))) {
    rankOf.set(value, before + (equal.length + 1) / 2);
    ties.push(equal.length);
    before += equal.length;
  }
  return { ranks: values.map((value) => rankOf.get(value)!), ties };
}

/**
 * The exact p-value: of all ways to choose the first group from the values, the share with a rank sum at least as extreme.
 * "ways[k][s]" counts the choices of k values with the sum s. Shared ranks end in .5, so all ranks are doubled.
 */
function exactRankP(ranks: number[], chosenCount: number): number {
  const doubled = ranks.map((rank) => Math.round(rank * 2));
  const observed = sum(doubled.slice(0, chosenCount));
  const largest = sum([...doubled].sort((x, y) => y - x).slice(0, chosenCount));
  const ways = range(chosenCount + 1).map(() => new Float64Array(largest + 1));
  ways[0][0] = 1;
  doubled.forEach((rank, i) => {
    for (let k = Math.min(i + 1, chosenCount); k > 0; k--) {
      const [from, to] = [ways[k - 1], ways[k]];
      for (let s = rank; s <= largest; s++) to[s] += from[s - rank];
    }
  });
  const all = ways[chosenCount];
  const share = (part: Float64Array) => sum(part) / sum(all);
  return Math.min(1, 2 * share(all.subarray(0, observed + 1)), 2 * share(all.subarray(observed)));
}

/** From this size on, R uses the normal distribution instead of counting all possibilities. */
export const LARGE_GROUP = 50;

/** Compares two groups by the order of their values, without assuming a normal distribution. */
export function mannWhitneyTest(a: number[], b: number[]): { u: number; p: number; isExact: boolean } | TestProblem {
  if (a.length < 2 || b.length < 2) return TOO_FEW;
  const { ranks, ties } = rankValues([...a, ...b]);
  if (ties.length === 1) return { problem: 'all values are equal' };
  const u = sum(ranks.slice(0, a.length)) - (a.length * (a.length + 1)) / 2;
  if (a.length < LARGE_GROUP && b.length < LARGE_GROUP) return { u, p: exactRankP(ranks, a.length), isExact: true };

  const all = a.length + b.length;
  const tieShare = sum(ties, (count) => count ** 3 - count) / (all * (all - 1));
  const spread = Math.sqrt(((a.length * b.length) / 12) * (all + 1 - tieShare));
  const distance = Math.abs(u - (a.length * b.length) / 2);
  // The continuity correction: ranks move in steps, but the normal distribution is smooth.
  return { u, p: Math.min(1, normalTail(Math.max(0, distance - 0.5) / spread)), isExact: false };
}

export interface Anova {
  f: number;
  /** The degrees of freedom between and within the groups. */
  degrees: [number, number];
  p: number;
  groupCount: number;
  /** The variance within the groups. Tukey's test needs it. */
  variance: number;
}

/** The classic one-way ANOVA: is any mean different? It assumes that all groups have a similar spread. Empty groups do not count. */
export function oneWayAnova(allGroups: number[][]): Anova | TestProblem {
  const groups = allGroups.filter((values) => values.length > 0);
  if (groups.length < 2) return { problem: 'there is only one group' };
  const all = groups.flat();
  const degrees: [number, number] = [groups.length - 1, all.length - groups.length];
  if (degrees[1] === 0) return { problem: 'every group has only one value' };
  const spreads = groups.map(describeSpread);
  const variance = sum(spreads, ({ squares }) => squares) / degrees[1];
  if (isConstant(Math.sqrt(variance), spreads.map(({ average }) => average))) return { problem: 'the values inside the groups do not vary' };
  const total = mean(all)!;
  const between = sum(spreads, ({ average }, i) => groups[i].length * (average - total) ** 2) / degrees[0];
  const f = between / variance;
  if (!Number.isFinite(variance) || !Number.isFinite(f)) return TOO_LARGE;
  return { f, degrees, p: fTail(f, ...degrees), groupCount: groups.length, variance };
}

/** Tukey's HSD test for two groups of an ANOVA. The p-value is already corrected for all pairs of groups. */
export function tukeyTest(a: number[], b: number[], { variance, groupCount, degrees }: Anova): number {
  const error = Math.sqrt((variance / 2) * (1 / a.length + 1 / b.length));
  return studentizedRangeTail(Math.abs(mean(a)! - mean(b)!) / error, groupCount, degrees[1]);
}

/** Holm and Bonferroni limit the risk of any false result, and Benjamini-Hochberg (BH) the share of false results. */
export type PCorrection = 'holm' | 'bonferroni' | 'bh' | 'none';

/** Corrects p-values for the number of tests. The order of the results is the order of the input. */
export function adjustPValues(values: number[], correction: PCorrection): number[] {
  const count = values.length;
  if (correction === 'none') return values;
  if (correction === 'bonferroni') return values.map((p) => Math.min(1, p * count));
  const order = range(count).sort((a, b) => values[a] - values[b]);
  const adjusted = Array<number>(count).fill(1);
  let limit = correction === 'holm' ? 0 : 1;
  // Holm goes from the smallest p-value up, and BH from the largest down. A corrected value never changes the order.
  for (const place of correction === 'holm' ? range(count) : range(count - 1, -1, -1)) {
    const p = values[order[place]];
    limit = correction === 'holm' ? Math.max(limit, Math.min(1, p * (count - place))) : Math.min(limit, (p * count) / (place + 1));
    adjusted[order[place]] = limit;
  }
  return adjusted;
}
