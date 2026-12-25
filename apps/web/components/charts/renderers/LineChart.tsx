"use client";

import React from "react";
import * as d3 from "d3";
import { createXReader, findXKind, orderXNames, readLinePoints, type Point, type XKind } from "@/lib/charts/line-points";
import { orderNames } from "@/lib/charts/name-order";
import { axisSettings, describeOutside, planAxis } from "@/lib/charts/value-axis";
import { pickColumn, readLabel, type Row } from "@/lib/charts/values";
import type { EditorStyles } from "@/lib/figures/types";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import { createFrame, plotArea, drawGrid, drawMessage, drawTitles, drawXAxis, drawYAxis, groupColor } from "../chart-frame";
import { drawLegend } from "../chart-legend";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

function createXScale(kind: Exclude<XKind, "number">, points: Point[], names: string[], width: number): any {
  if (kind === "category") return d3.scalePoint().domain(names).range([0, width]).padding(0.5);
  return d3.scaleTime().domain(d3.extent(points, (p) => p.x as number) as [number, number]).range([0, width]);
}

/** Puts the points in order and averages measurements that share the same x. */
function toLine(points: Point[], names: string[]): Point[] {
  const line = [...d3.group(points, (p) => p.x)].map(([x, list]) => ({ x, y: d3.mean(list, (p) => p.y)! }));
  const placeOf = ({ x }: Point) => (typeof x === "number" ? x : names.indexOf(x));
  return line.sort((a, b) => placeOf(a) - placeOf(b));
}

/**
 * The y axis, and the x axis when it holds numbers. "measured" are the values behind the means: a log scale needs all of them above 0.
 * A line chart shows 0 on the y axis, except on a log scale.
 */
function planAxes(kind: XKind, points: Point[], measured: Point[], columns: { x: string; y: string }, styles?: EditorStyles) {
  const heights = points.map((point) => point.y);
  const domain = d3.extent(axisSettings("y", styles).isLog ? heights : [0, ...heights]) as [number, number];
  const yAxis = planAxis("y", styles, { column: columns.y, values: measured.map((point) => point.y), domain });
  const xAxis = kind === "number" ? planAxis("x", styles, { column: columns.x, values: measured.map((point) => point.x as number) }) : null;
  const { min, max, isLog } = axisSettings("x", styles);
  const isIgnored = !xAxis && (min !== undefined || max !== undefined || isLog);
  return {
    xAxis,
    yAxis,
    problem: xAxis?.problem ?? yAxis.problem,
    axisNotes: [
      isIgnored ? "The limits and the scale of the x axis need a column with numbers" : "",
      describeOutside(xAxis ? points.filter((point) => xAxis.isOutside(point.x as number)).length : 0, "x"),
      describeOutside(heights.filter(yAxis.isOutside).length, "y"),
    ],
  };
}

const draw: DrawChart = (svg, { data, config, styles, annotations }, size) => {
  const columns = Object.keys(data[0]);
  const xKey = pickColumn(data, config?.mappings?.x, [columns[0]]);
  const yKey = pickColumn(data, config?.mappings?.y, [columns[1]]);
  const groupKey = pickColumn(data, config?.mappings?.color, []);
  if (!xKey || !yKey) return drawMessage(svg, size, "Choose the columns for the x and y axis.");

  const xValues = data.map((row: Row) => row[xKey]);
  const kind = findXKind(xValues);
  const readX = createXReader(kind, xValues);
  if (!readX) return drawMessage(svg, size, `Is "${xValues.find(readLabel)}" day/month or month/day? Write dates as year-month-day.`);

  const { points, notes } = readLinePoints(data, readX, { x: xKey, y: yKey, group: groupKey });
  if (points.length === 0) return drawMessage(svg, size, `Choose another y column: "${yKey}" has no numbers.`);

  const names = kind === "category" ? orderXNames(points) : [];
  const colorOf = groupColor(styles);
  const lines = orderNames([...d3.group(points, (p) => p.group)], styles?.nameOrder?.color, ([name]) => name).map(([label, list], i) => ({
    label, points: toLine(list, names), color: colorOf(label, i),
  }));
  const isAveraged = d3.sum(lines, (line) => line.points.length) < points.length;
  const legend = styles?.groupColors ? [] : lines.filter((line) => line.label);

  const drawn = lines.flatMap((line) => line.points);
  const { xAxis, yAxis, axisNotes, problem } = planAxes(kind, drawn, points, { x: xKey, y: yKey }, styles);
  if (problem) return drawMessage(svg, size, problem);
  const isShown = (point: Point) => !xAxis?.isOutside(point.x as number) && !yAxis.isOutside(point.y);

  const frame = createFrame(svg, size, styles, { legend, notes: [...notes, ...axisNotes] });
  const { g, innerWidth, innerHeight } = frame;
  const x: any = xAxis?.createScale([0, innerWidth]) ?? createXScale(kind as "date" | "category", points, names, innerWidth);
  const y = yAxis.createScale([innerHeight, 0]);

  drawGrid(frame, y, styles, config);
  drawXAxis(frame, d3.axisBottom(x), xKey, styles);
  drawYAxis(frame, d3.axisLeft(y), isAveraged ? `Mean ${yKey}` : yKey, styles);

  const path = d3.line<Point>().x((p) => x(p.x)).y((p) => y(p.y));
  const area = plotArea(frame, yAxis.hasLimits || Boolean(xAxis?.hasLimits));
  for (const line of lines) {
    area.append("path")
      .attr("class", "line")
      .attr("fill", "none")
      .attr("stroke", line.color)
      .attr("stroke-width", styles?.lineWidth || 2)
      .attr("d", path(line.points));
    g.append("g")
      .selectAll("circle")
      .data(line.points.filter(isShown))
      .join("circle")
      .attr("cx", (p) => x(p.x))
      .attr("cy", (p) => y(p.y))
      .attr("r", 2.5)
      .attr("fill", line.color);
  }
  drawLegend(frame, styles);
  renderAnnotations(g, annotations, { xScale: x, yScale: y, innerWidth, innerHeight, data: drawn.filter(isShown), xKey: "x", yKey: "y" });
  drawTitles(svg, frame, size.width, styles, config);
};

export function LineChart(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
