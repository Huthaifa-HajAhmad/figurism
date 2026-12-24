import { extent, scaleLinear, scaleLog, type ScaleContinuousNumeric } from 'd3';
import type { EditorStyles } from '../figures/types';

export type ValueScale = ScaleContinuousNumeric<number, number>;
type AxisName = 'x' | 'y';

/** A number axis with the settings of the user. */
export interface ValueAxis {
  /** Why the settings do not work with these values. The chart then shows this text. */
  problem: string | null;
  isLog: boolean;
  /** True when the user chose an end of the axis, so marks can reach over it. */
  hasLimits: boolean;
  isOutside: (value: number) => boolean;
  createScale: (range: [number, number]) => ValueScale;
}

interface AxisValues {
  /** The name of the column, for messages. */
  column: string;
  /** Every number that the axis has to show. */
  values: number[];
  /** The ends of the axis without limits of the user. They are the smallest and the largest value if nothing else is given. */
  domain?: [number, number];
}

export function axisSettings(axis: AxisName, styles?: EditorStyles) {
  return axis === 'x'
    ? { min: styles?.xMin, max: styles?.xMax, isLog: styles?.xScale === 'log' }
    : { min: styles?.yMin, max: styles?.yMax, isLog: styles?.yScale === 'log' };
}

/** A logarithm exists only above 0. Leaving the other values out silently would change the result that the figure shows. */
function findLogProblem(column: string, values: number[], limits: (number | undefined)[]): string | null {
  const count = values.filter((value) => value <= 0).length;
  if (count > 0) return `A log scale cannot show 0 or negative numbers: "${column}" has ${count}. Choose the linear scale.`;
  return limits.some((limit) => limit !== undefined && limit <= 0) ? 'The ends of a log scale must be above 0.' : null;
}

/** Joins the values of a chart with the limits and the scale that the user chose. */
export function planAxis(axis: AxisName, styles: EditorStyles | undefined, { column, values, domain }: AxisValues): ValueAxis {
  const { min, max, isLog } = axisSettings(axis, styles);
  const automatic = domain ?? (extent(values) as [number, number]);
  const scale: ValueScale = isLog ? scaleLog() : scaleLinear();
  // The round ends fit to the part that the figure shows, not to values behind a limit.
  const [first, last] = scale.domain([min ?? automatic[0], max ?? automatic[1]]).nice().domain();
  const ends = [min ?? first, max ?? last];
  scale.domain(ends);
  if (isLog) {
    // D3 would write 1e+0 and 1e+1 instead of 1 and 10.
    const format = scale.tickFormat.bind(scale);
    scale.tickFormat = (count?: number) => format(count, '~g');
  }
  const hasLimits = min !== undefined || max !== undefined;
  const isReversed = hasLimits && ends[0] >= ends[1];
  return {
    problem: (isLog ? findLogProblem(column, values, [min, max]) : null) ??
      (isReversed ? `The lowest value of the ${axis} axis must be below the highest one (${ends[0]} to ${ends[1]}).` : null),
    isLog,
    hasLimits,
    isOutside: (value) => value < ends[0] || value > ends[1],
    createScale: (range) => scale.range(range) as ValueScale,
  };
}

/** Says how many values the limits hide. "isSummary" is true when a mean or a box still counts them. */
export function describeOutside(count: number, axis: AxisName, isSummary = false): string {
  if (count === 0) return '';
  const start = count === 1 ? '1 value lies' : `${count} values lie`;
  return `${start} outside the ${axis} axis${isSummary ? `, but still ${count === 1 ? 'counts' : 'count'} in the summary` : ''}`;
}

/** The ends of an axis that also shows the cutoff line of the user. */
export function includeCutoff(axis: AxisName, values: number[], styles?: EditorStyles): [number, number] {
  const cutoff = axis === 'x' ? styles?.thresholdX : styles?.thresholdY;
  const isShown = styles?.showThresholds && cutoff !== undefined && !(axisSettings(axis, styles).isLog && cutoff <= 0);
  return extent(isShown ? [...values, cutoff] : values) as [number, number];
}

/** For a box or violin on a log scale. The median of an even number of values, for example, differs a little from the usual one. */
export const describeLogSummary = (parts: string) => `${parts} are calculated from the logarithms`;
