import * as d3 from "d3";
import { kaplanMeier, medianSurvival, type SurvivalRecord, type SurvivalStep } from "@/lib/charts/statistics";
import type { Frame } from "./chart-frame";

/** How certain a survival curve is: its confidence band, and the median survival with its interval. */

interface Group {
  name: string;
  records: SurvivalRecord[];
  color: string;
}

type Scale = d3.ScaleLinear<number, number>;

/** The band ends where the last patient had the event, because there is no interval after that. */
export function drawBand(g: Frame["g"], records: SurvivalRecord[], x: Scale, y: Scale, color: string) {
  const { steps } = kaplanMeier(records);
  const withLimits = steps.filter((step) => step.lower !== null);
  const end = steps[withLimits.length];
  const area = d3.area<SurvivalStep>().curve(d3.curveStepAfter).x((step) => x(step.time)).y0((step) => y(step.lower!)).y1((step) => y(step.upper!));
  g.append("path")
    .attr("class", "confidence-band")
    .attr("fill", color)
    .attr("fill-opacity", 0.15)
    .attr("d", area(end ? [...withLimits, { ...withLimits[withLimits.length - 1], time: end.time }] : withLimits));
}

export function describeBand(groups: Group[]): string {
  const hasEvents = groups.some(({ records }) => records.some((record) => record.event));
  return hasEvents ? "Areas show the 95% confidence interval" : "No confidence interval: there is no event";
}

const writeTime = (time: number | null) => (time === null ? "not reached" : String(Number(time.toPrecision(6))));

/** For example "Median survival: Drug 31 (95% CI 18 to not reached); Placebo not reached". */
export function describeMedians(groups: Group[]): string {
  const texts = groups.map(({ name, records }) => {
    const { median, lower, upper } = medianSurvival(kaplanMeier(records).steps);
    const interval = median === null && lower === null ? "" : ` (95% CI ${writeTime(lower)} to ${writeTime(upper)})`;
    return `${groups.length > 1 ? `${name} ` : ""}${writeTime(median)}${interval}`;
  });
  return `Median survival: ${texts.join("; ")}`;
}

/** Dashed lines from 50% to each curve and down to its time. A group that did not reach 50% has no line. */
export function drawMedians({ g }: Frame, groups: Group[], x: Scale, y: Scale) {
  const medians = groups.flatMap(({ records, color }) => {
    const { median } = medianSurvival(kaplanMeier(records).steps);
    return median === null ? [] : [{ median, color }];
  });
  if (medians.length === 0) return;
  const addLine = (from: [number, number], to: [number, number], color: string) =>
    g.append("line").attr("class", "median-line").attr("x1", from[0]).attr("y1", from[1]).attr("x2", to[0]).attr("y2", to[1])
      .attr("stroke", color).attr("stroke-dasharray", "4,3");
  addLine([0, y(0.5)], [x(Math.max(...medians.map(({ median }) => median))), y(0.5)], "#6B7280");
  for (const { median, color } of medians) addLine([x(median), y(0.5)], [x(median), y(0)], color);
}
