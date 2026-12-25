import { range, sum } from 'd3';

/** The probabilities behind the tests that compare groups. All are checked against R. */

const LANCZOS = [
  676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012,
  9.9843695780195716e-6, 1.5056327351493116e-7,
];

/** The logarithm of the gamma function, for values from 0.5 (approximation of Lanczos). The function itself gets too large for a computer. */
function logGamma(value: number): number {
  const x = value - 1;
  const series = 0.99999999999980993 + sum(LANCZOS, (factor, i) => factor / (x + i + 1));
  const t = x + LANCZOS.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(series);
}

const TINY = 1e-300;
const MOST_STEPS = 1000;

/** The continued fraction of the beta distribution, calculated with the method of Lentz. */
function betaFraction(x: number, a: number, b: number): number {
  const avoidZero = (value: number) => (Math.abs(value) < TINY ? TINY : value);
  let c = 1;
  let d = 1 / avoidZero(1 - ((a + b) * x) / (a + 1));
  let result = d;
  for (let m = 1; m <= MOST_STEPS; m++) {
    const even = (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m));
    const odd = (-(a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1));
    let change = 1;
    for (const factor of [even, odd]) {
      d = 1 / avoidZero(1 + factor * d);
      c = avoidZero(1 + factor / c);
      change = c * d;
      result *= change;
    }
    if (Math.abs(change - 1) < 1e-15) break;
  }
  return result;
}

/** The share of a beta distribution below x. "rest" is 1 - x, which the caller knows more exactly when x is close to 1. */
function betaShare(x: number, rest: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (rest <= 0) return 1;
  const front = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(rest));
  // The fraction ends quickly only on one side, so the other side uses the mirrored distribution.
  return x < (a + 1) / (a + b + 2) ? (front * betaFraction(x, a, b)) / a : 1 - (front * betaFraction(rest, b, a)) / b;
}

/** The two-sided p-value of a t value. The degrees of freedom can be a fraction, as in Welch's test. */
export function tTail(t: number, degrees: number): number {
  if (Math.abs(t) === Infinity) return 0;
  const whole = degrees + t * t;
  return betaShare(degrees / whole, (t * t) / whole, degrees / 2, 0.5);
}

/** The p-value of an F value. */
export function fTail(f: number, degreesBetween: number, degreesWithin: number): number {
  if (f === Infinity) return 0;
  const whole = degreesWithin + degreesBetween * f;
  return betaShare(degreesWithin / whole, (degreesBetween * f) / whole, degreesWithin / 2, degreesBetween / 2);
}

const bell = (z: number) => Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);

/** The share of a normal distribution above z, for z from 0. */
function upperNormal(z: number): number {
  if (z > 3) {
    // Far away from the middle, a continued fraction stays exact for very small results.
    let fraction = z;
    for (let k = 60; k > 0; k--) fraction = z + k / fraction;
    return bell(z) / fraction;
  }
  let term = z;
  let total = z;
  for (let k = 3; term > 1e-17; k += 2) {
    term *= (z * z) / k;
    total += term;
  }
  return 0.5 - bell(z) * total;
}

/** The two-sided p-value of a z value. */
export const normalTail = (z: number) => 2 * upperNormal(Math.abs(z));

const normalShare = (z: number) => (z > 0 ? 1 - upperNormal(z) : upperNormal(-z));

/** Adds up a smooth function between two ends with Simpson's rule. "steps" must be even. */
function integrate(from: number, to: number, steps: number, valueAt: (x: number) => number): number {
  const step = (to - from) / steps;
  return (step / 3) * sum(range(steps + 1), (i) => (i === 0 || i === steps ? 1 : i % 2 === 1 ? 4 : 2) * valueAt(from + i * step));
}

/**
 * The chance that the largest and the smallest of several normal values are more than "width" apart.
 * z is the largest value: all others lie between z - width and z.
 */
function rangeTail(width: number, groups: number): number {
  if (width <= 0) return 1;
  // The difference to "all others lie anywhere below z" keeps very small results exact.
  return integrate(-8, 8.5, 120, (z) => {
    const below = normalShare(z);
    const outside = normalShare(z - width);
    if (below === 0) return 0;
    return groups * bell(z) * below ** (groups - 1) * -Math.expm1((groups - 1) * Math.log1p(-Math.min(1, outside / below)));
  });
}

/**
 * The p-value of Tukey's test: the chance of a studentized range above q. The spread of the values is itself only
 * an estimate, so the result is the mean over all spreads that these degrees of freedom allow.
 */
export function studentizedRangeTail(q: number, groups: number, degrees: number): number {
  if (Number.isNaN(q)) return NaN;
  if (q <= 0) return 1;
  if (q === Infinity) return 0;
  const half = degrees / 2;
  const logFactor = Math.log(2) + half * Math.log(half) - logGamma(half);
  // The estimated spread, divided by the real one, lies almost always around 1. For a large q, only the smaller spreads
  // around "center" count. The ends lie so far away from both that the rest is too small to matter.
  const center = 0.5 * Math.log(degrees / (degrees + (q * q) / 2));
  const from = center - 25 / degrees - Math.sqrt(25 / degrees);
  const to = Math.min(Math.log(1 + 9 / Math.sqrt(2 * degrees)), center + Math.sqrt(40 / degrees));
  const p = integrate(from, to, 240, (logSpread) => {
    const spread = Math.exp(logSpread);
    return Math.exp(logFactor + degrees * logSpread - half * spread * spread) * rangeTail(q * spread, groups);
  });
  return Math.min(1, p);
}
