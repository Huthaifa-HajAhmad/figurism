"use client";

import React from "react";
import * as d3 from "d3";
import type { EditorStyles, FigureAnnotation } from "@/lib/figures/types";
import { barName, describeColumnErrors, describeErrors, readBars, type Bar } from "@/lib/charts/bars";
import { testBrackets } from "@/lib/charts/bracket-tests";
import { comparedInOrder } from "@/lib/charts/compared-groups";
import { BODY_FONT } from "@/lib/charts/fonts";
import { describeUnusedValues } from "@/lib/charts/left-out";
import { orderNames } from "@/lib/charts/name-order";
import { planAxis, type ValueScale } from "@/lib/charts/value-axis";
import { pickColumn } from "@/lib/charts/values";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import {
  categoryRotation, createFrame, drawGrid, drawMessage, drawTitles, drawUserLimits, drawXAxis, drawYAxis, groupColor,
  plotArea, xAxisHeight, type Frame,
} from "../chart-frame";
import { drawLegend, legendRoom } from "../chart-legend";
import { textWidth } from "../chart-notes";
import { drawSingleValues } from "../single-values";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";

export interface ChartProps {
  data: any[];
  config?: any;
  styles?: any;
  annotations?: FigureAnnotation[];
  journalPreset?: string;
  width?: number;
  height?: number;
}

/** Where a bar starts on the x axis, and how wide it is. */
interface BarPlaces {
  left: (bar: Pick<Bar, "category" | "group">) => number;
  width: number;
}

function placeBars(x: d3.ScaleBand<string>, groups: string[]): BarPlaces {
  const inside = d3.scaleBand().domain(groups).range([0, x.bandwidth()]).padding(groups.length > 1 ? 0.08 : 0);
  return { left: (bar) => x(bar.category)! + inside(bar.group)!, width: inside.bandwidth() };
}

/** Annotations find a whole category by its name, and one bar of a grouped chart by its full name. */
function annotationScale(x: d3.ScaleBand<string>, bars: Bar[], places: BarPlaces) {
  const single = new Map(bars.map((bar) => [barName(bar.category, bar.group), places.left(bar)]));
  const find = (name: string) => {
    const category = x(name);
    return category === undefined ? single.get(name) : category + (x.bandwidth() - places.width) / 2;
  };
  return Object.assign(find, { bandwidth: () => places.width });
}

/** The ends of everything that is drawn for a bar: its error, and its single values when they are shown. */
const barMarks = ({ mean, error, values }: Bar, showPoints: boolean) =>
  [mean - (error ?? 0), mean + (error ?? 0), ...(showPoints ? values : [])];

/** The values that the y axis must show: zero, the marks of the bars, and a limit that is switched on. */
function yDomain(bars: Bar[], showPoints: boolean, styles?: EditorStyles): [number, number] {
  const shown = [0, ...bars.flatMap((bar) => barMarks(bar, showPoints))];
  if (styles?.showThresholds && styles.thresholdY !== undefined) shown.push(styles.thresholdY * 1.1);
  return d3.extent(shown) as [number, number];
}

/** A bar shows its value with its length, so it must start at 0 and has no log scale. */
function planBarAxis(bars: Bar[], column: string, showPoints: boolean, styles?: EditorStyles) {
  const limits = { ...styles, yMin: styles?.yMin && Math.min(0, styles.yMin), yMax: styles?.yMax && Math.max(0, styles.yMax), yScale: undefined };
  const axis = planAxis("y", limits, { column, values: [], domain: yDomain(bars, showPoints, styles) });
  const cut = bars.filter((bar) => barMarks(bar, showPoints).some(axis.isOutside)).length;
  const isMoved = limits.yMin !== styles?.yMin || limits.yMax !== styles?.yMax;
  return {
    axis,
    axisNotes: [
      isMoved ? "Bars start at 0, so the y axis includes 0" : "",
      cut > 0 ? `${cut === 1 ? "1 bar reaches" : `${cut} bars reach`} over the end of the y axis` : "",
    ],
  };
}

function drawBars({ g }: Frame, bars: Bar[], y: ValueScale, places: BarPlaces, color: (bar: Bar) => string, styles?: EditorStyles) {
  g.selectAll(".bar")
    .data(bars)
    .join("rect")
    .attr("class", "bar")
    .attr("x", places.left)
    .attr("y", (bar) => y(Math.max(0, bar.mean)))
    .attr("width", places.width)
    .attr("height", (bar) => Math.abs(y(bar.mean) - y(0)))
    .attr("rx", styles?.barRadius ?? 3)
    .attr("fill", color)
    .attr("opacity", styles?.pointOpacity ?? 1);
}

function drawErrorBars({ g }: Frame, bars: Bar[], y: ValueScale, places: BarPlaces) {
  for (const bar of bars) {
    if (bar.error === null) continue;
    const center = places.left(bar) + places.width / 2;
    const [top, bottom] = [y(bar.mean + bar.error), y(bar.mean - bar.error)];
    const cap = Math.min(6, places.width / 4);
    const mark = g.append("g").attr("class", "error-bar").attr("stroke", "#1F2937").attr("stroke-width", 1.25);
    mark.append("line").attr("x1", center).attr("x2", center).attr("y1", top).attr("y2", bottom);
    for (const end of [top, bottom]) {
      mark.append("line").attr("x1", center - cap).attr("x2", center + cap).attr("y1", end).attr("y2", end);
    }
  }
}

function drawCounts({ g }: Frame, bars: Bar[], y: ValueScale, places: BarPlaces, showPoints: boolean) {
  const center = (bar: Bar) => places.left(bar) + places.width / 2;
  const top = (bar: Bar) => y(d3.max([0, ...barMarks(bar, showPoints)])!) - 4;
  // The count of a cut bar stands inside the plot. A white box keeps it readable on the colour of the bar.
  const highest = 10;
  for (const bar of bars.filter((item) => top(item) < highest)) {
    const width = textWidth([String(bar.n)], 10) + 4;
    g.append("rect").attr("class", "bar-n-box").attr("x", center(bar) - width / 2).attr("y", 1).attr("width", width).attr("height", 11).attr("fill", "#FFFFFF");
  }
  g.selectAll(".bar-n")
    .data(bars)
    .join("text")
    .attr("class", "bar-n")
    .attr("x", center)
    .attr("y", (bar) => Math.max(highest, top(bar)))
    .attr("text-anchor", "middle")
    .attr("font-family", BODY_FONT)
    .attr("font-size", 10)
    .attr("fill", "#4B5563")
    .text((bar) => bar.n);
}

/** Colours the groups, or the categories when there are no groups. Only groups need a legend. */
function colorBars(bars: Bar[], names: string[], groups: string[], styles?: EditorStyles) {
  const colorOf = groupColor(styles);
  const isGrouped = groups.some((name) => name !== "");
  const color = ({ group, category }: Bar) =>
    isGrouped ? colorOf(group, groups.indexOf(group)) : colorOf(category, names.indexOf(category));
  const hasLegend = isGrouped && !styles?.groupColors;
  return { color, legend: hasLegend ? groups.map((label, i) => ({ label, color: colorOf(label, i) })) : [] };
}

const draw: DrawChart = (svg, { data, config, styles, annotations }, size) => {
  const columns = Object.keys(data[0]);
  const xKey = pickColumn(data, config?.mappings?.x, [columns[0]]);
  const yKey = pickColumn(data, config?.mappings?.y, [columns[1]]);
  const groupColumn = pickColumn(data, config?.mappings?.group, []);
  // Groups that repeat the categories add nothing: every bar has its own colour already.
  const groupKey = groupColumn === xKey ? undefined : groupColumn;
  const errorKey = pickColumn(data, config?.mappings?.yError, []);
  if (!xKey || !yKey) return drawMessage(svg, size, "Choose the columns for category and value.");

  // Several rows of one bar would be drawn on top of each other, so the bar shows their mean.
  const bars = readBars(data, { x: xKey, y: yKey, group: groupKey, error: errorKey }, styles?.errorBars);
  if (bars.length === 0) return drawMessage(svg, size, `Choose other columns: no row has a name and a number in "${yKey}".`);

  const names = orderNames([...new Set(bars.map((bar) => bar.category))], styles?.nameOrder?.x);
  const groups = orderNames([...new Set(bars.map((bar) => bar.group))], styles?.nameOrder?.group);
  const { color, legend } = colorBars(bars, names, groups, styles);
  const errors = errorKey
    ? { text: describeColumnErrors(bars, errorKey, styles?.errorBars), showN: false }
    : styles?.errorBars && describeErrors(bars, styles.errorBars);
  // A bar with one value ends at this value, so a point would show nothing new.
  const showPoints = Boolean(styles?.showPoints) && bars.some((bar) => bar.n > 1);
  const { axis, axisNotes } = planBarAxis(bars, yKey, showPoints, styles);
  if (axis.problem) return drawMessage(svg, size, axis.problem);
  const barNames = bars.map((bar) => barName(bar.category, bar.group));
  const tested = testBrackets(annotations, comparedInOrder(barNames, data, { names: groupKey ? [xKey, groupKey] : [xKey], value: yKey }, styles?.testSubject), { ...styles, yScale: undefined }, {
    problem: errorKey && "the table holds means, not single values",
    categories: groupKey ? names : [],
  });
  const rotation = categoryRotation(names, size.width - legendRoom(legend, size.width, styles?.marginLeft ?? 65));
  const frame = createFrame(svg, size, styles, {
    bottom: xAxisHeight(names, rotation), legend,
    notes: [
      errors?.text ?? "",
      styles?.showPoints && !showPoints ? "No single values: every bar has one value" : "",
      ...axisNotes,
      ...describeUnusedValues(data, { values: [yKey], names: groupKey ? [xKey, groupKey] : [xKey] }),
      ...tested.notes,
    ],
  });
  const { g, innerWidth, innerHeight } = frame;
  const x = d3.scaleBand().domain(names).range([0, innerWidth]).padding(0.25);
  const y = axis.createScale([innerHeight, 0]);
  const area = { ...frame, g: plotArea(frame, axis.hasLimits) };
  const places = placeBars(x, groups);

  drawGrid(frame, y, styles, config);
  drawXAxis(frame, d3.axisBottom(x), xKey, styles, rotation);
  drawYAxis(frame, d3.axisLeft(y), bars.some((bar) => bar.n > 1) ? `Mean ${yKey}` : yKey, styles);
  drawBars(area, bars, y, places, color, styles);
  if (y.domain()[0] < 0) {
    g.append("line").attr("x2", innerWidth).attr("y1", y(0)).attr("y2", y(0)).attr("stroke", "#4B5563");
  }
  if (showPoints) for (const bar of bars) drawSingleValues(g, bar.values.filter((value) => !axis.isOutside(value)), y, places.left(bar) + places.width / 2, places.width);
  if (errors) drawErrorBars(area, bars, y, places);
  if (errors?.showN) drawCounts(frame, bars, y, places, showPoints);
  drawLegend(frame, styles);
  drawUserLimits(frame, styles, { y });
  renderAnnotations(g, tested.annotations, {
    xScale: annotationScale(x, bars, places), yScale: y, innerWidth, innerHeight, data: bars, xKey: "category", yKey: "mean",
  });
  drawTitles(svg, frame, size.width, styles, config);
};

export function BarChart(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
