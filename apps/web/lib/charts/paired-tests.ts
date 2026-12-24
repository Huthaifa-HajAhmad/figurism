import { sum } from 'd3';
import { normalTail, tTail } from './distributions';
import { describeSpread, isConstant, LARGE_GROUP, rankValues, type TestProblem } from './group-tests';

/** Tests for two values of the same subjects. The values of one subject have the same place in both lists. Checked against R. */

const TOO_FEW: TestProblem = { problem: 'fewer than 2 subjects are in both groups' };

/** The changes without the rounding of the computer, which stores 0.3 - 0.2 and 0.2 - 0.1 as two different numbers. */
const findChanges = (a: number[], b: number[]) => a.map((value, i) => Number((value - b[i]).toPrecision(12)));

/** Asks if the mean change is different from zero. */
export function pairedTTest(a: number[], b: number[]): { t: number; degrees: number; p: number } | TestProblem {
  if (a.length < 2) return TOO_FEW;
  const { average, squares } = describeSpread(findChanges(a, b));
  const degrees = a.length - 1;
  const error = Math.sqrt(squares / degrees / a.length);
  if (!Number.isFinite(error)) return { problem: 'the values are too large' };
  if (isConstant(error, [average])) return { problem: 'every subject has the same change' };
  const t = average / error;
  return { t, degrees, p: tTail(t, degrees) };
}

/** The exact p-value: of all ways to give each rank a plus or a minus, the share with a sum at least as extreme. Shared ranks end in .5, so all are doubled. */
function exactSignP(ranks: number[], observed: number): number {
  const doubled = ranks.map((rank) => Math.round(rank * 2));
  const ways = new Float64Array(sum(doubled) + 1);
  ways[0] = 1;
  for (const rank of doubled) {
    for (let s = ways.length - 1; s >= rank; s--) ways[s] += ways[s - rank];
  }
  const place = Math.round(observed * 2);
  const share = (part: Float64Array) => sum(part) / 2 ** ranks.length;
  return Math.min(1, 2 * share(ways.subarray(0, place + 1)), 2 * share(ways.subarray(place)));
}

/** Ranks the changes by their size, and adds up the ranks of the positive ones. */
function rankChanges(changes: number[]) {
  const { ranks, ties } = rankValues(changes.map(Math.abs));
  return { v: sum(ranks, (rank, i) => (changes[i] > 0 ? rank : 0)), ranks, ties };
}

/** Asks if increases or decreases prevail, by the order of the changes. It does not assume a normal distribution. */
export function wilcoxonTest(a: number[], b: number[]): { v: number; p: number; isExact: boolean } | TestProblem {
  if (a.length < 2) return TOO_FEW;
  const changes = findChanges(a, b);
  const real = changes.filter((change) => change !== 0);
  if (real.length === 0) return { problem: 'no subject has a change' };
  if (changes.length < LARGE_GROUP) {
    // A change of zero takes a rank, but it has no sign (the method of Pratt). R does the same for the exact test.
    const { v, ranks } = rankChanges(changes);
    return { v, p: exactSignP(ranks.filter((_, i) => changes[i] !== 0), v), isExact: true };
  }
  // For the approximation, R leaves out changes of zero first.
  const { v, ties } = rankChanges(real);
  const n = real.length;
  const spread = Math.sqrt((n * (n + 1) * (2 * n + 1)) / 24 - sum(ties, (count) => count ** 3 - count) / 48);
  const distance = Math.abs(v - (n * (n + 1)) / 4);
  return { v, p: Math.min(1, normalTail(Math.max(0, distance - 0.5) / spread)), isExact: false };
}
