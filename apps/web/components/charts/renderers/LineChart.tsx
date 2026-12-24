"use client";

import React from "react";
import * as d3 from "d3";
import { createDateReader } from "@/lib/charts/dates";
import { describeLimits, describeUnusableRows } from "@/lib/charts/left-out";
import { isLimit, readMeasurement } from "@/lib/charts/limits";
import { pickColumn, readLabel, readNumber, type Row } from "@/lib/charts/values";
import { isDateValue } from "@/lib/parser/column-inference";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import {
  createFrame, drawGrid, drawLegend, drawMessage, drawTitles, drawXAxis, drawYAxis, groupColor, legendWidth,
} from "../chart-frame";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

interface Point {
  x: number | string;
  y: number;
}

type XKind = "number" | "date" | "category";

function findXKind(values: unknown[]): XKind {
  const present = values.filter((value) => readLabel(value) !== null);
  if (present.every((value) => !(value instanceof Date) && readNumber(value) !== null)) return "number";
  return present.every((value) => isDateValue(value, String(value))) ? "date" : "category";
}

/** The function that reads the x values, or null when the dates of the column can be read in two ways. */
function createXReader(kind: XKind, values: unknown[]): ((value: unknown) => number | string | null) | null {
  if (kind === "number") return readNumber;
  return kind === "category" ? readLabel : createDateReader(values);
}

function createXScale(kind: XKind, points: Point[], width: number): any {
  if (kind === "category") return d3.scalePoint().domain(points.map((p) => String(p.x))).range([0, width]).padding(0.5);
  const domain = d3.extent(points, (p) => p.x as number) as [number, number];
  return kind === "date"
    ? d3.scaleTime().domain(domain).range([0, width])
    : d3.scaleLinear().domain(domain).nice().range([0, width]);
}

/** Puts the points in order and averages measurements that share the same x. */
function toLine(points: Point[]): Point[] {
  const line = [...d3.group(points, (p) => p.x)].map(([x, list]) => ({ x, y: d3.mean(list, (p) => p.y)! }));
  return typeof line[0].x === "number" ? line.sort((a, b) => d3.ascending(a.x, b.x)) : line;
}

/**
 * Reads the points of all lines, and the notes about cells that are not in the figure as they are in the table.
 * The mean of repeated measurements needs exact values, so a table with repeats leaves out limits such as "<20".
 */
function readPoints(data: Row[], readX: (value: unknown) => number | string | null, xKey: string, yKey: string, groupKey?: string) {
  const rows = data.filter((row) => readX(row[xKey]) !== null && readMeasurement(row[yKey]));
  const groupOf = (row: Row) => (groupKey && readLabel(row[groupKey])) || "";
  const isRepeated = d3.flatRollup(rows, (list) => list.length, groupOf, (row) => readX(row[xKey])).length < rows.length;
  const used = isRepeated ? rows.filter((row) => !isLimit(row[yKey])) : rows;
  return {
    points: used.map((row) => ({ x: readX(row[xKey])!, y: readMeasurement(row[yKey])!.value, group: groupOf(row) })),
    notes: [
      describeUnusableRows(data.length - rows.length, [xKey, yKey]),
      describeLimits(rows, [yKey], isRepeated ? "left out" : "drawn"),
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

  const { points, notes } = readPoints(data, readX, xKey, yKey, groupKey);
  if (points.length === 0) return drawMessage(svg, size, `Choose another y column: "${yKey}" has no numbers.`);

  const colorOf = groupColor(styles);
  const lines = [...d3.group(points, (p) => p.group)].map(([label, list], i) => ({
    label, points: toLine(list), color: colorOf(label, i),
  }));
  const isAveraged = d3.sum(lines, (line) => line.points.length) < points.length;
  const legend = styles?.groupColors ? [] : lines.filter((line) => line.label);

  const frame = createFrame(svg, size, styles, { right: legend.length ? legendWidth(legend.map((l) => l.label)) : 0, notes });
  const { g, innerWidth, innerHeight } = frame;
  const x = createXScale(kind, points, innerWidth);
  const drawn = lines.flatMap((line) => line.points);
  const y = d3
    .scaleLinear()
    .domain([Math.min(0, d3.min(drawn, (p) => p.y)!), Math.max(0, d3.max(drawn, (p) => p.y)!)])
    .nice()
    .range([innerHeight, 0]);

  drawGrid(frame, y, styles, config);
  drawXAxis(frame, d3.axisBottom(x), xKey, styles);
  drawYAxis(frame, d3.axisLeft(y), isAveraged ? `Mean ${yKey}` : yKey, styles);

  const path = d3.line<Point>().x((p) => x(p.x)).y((p) => y(p.y));
  for (const line of lines) {
    g.append("path")
      .attr("class", "line")
      .attr("fill", "none")
      .attr("stroke", line.color)
      .attr("stroke-width", styles?.lineWidth || 2)
      .attr("d", path(line.points));
    g.append("g")
      .selectAll("circle")
      .data(line.points)
      .join("circle")
      .attr("cx", (p) => x(p.x))
      .attr("cy", (p) => y(p.y))
      .attr("r", 2.5)
      .attr("fill", line.color);
  }
  drawLegend(frame, legend, styles);
  renderAnnotations(g, annotations, { xScale: x, yScale: y, innerWidth, innerHeight, data: drawn, xKey: "x", yKey: "y" });
  drawTitles(svg, frame, size.width, styles, config);
};

export function LineChart(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
