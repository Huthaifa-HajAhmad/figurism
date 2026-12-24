"use client";

import React from "react";
import * as d3 from "d3";
import { describeLimits, describeUnusableRows } from "@/lib/charts/left-out";
import { readMeasurement } from "@/lib/charts/limits";
import { orderNames } from "@/lib/charts/name-order";
import { describeOutside, includeCutoff, planAxis } from "@/lib/charts/value-axis";
import { pickColumn, readLabel } from "@/lib/charts/values";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import { createFrame, drawGrid, drawMessage, drawTitles, drawUserLimits, drawXAxis, drawYAxis, groupColor } from "../chart-frame";
import { drawLegend } from "../chart-legend";
import { connectMarks } from "../row-marks";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

const draw: DrawChart = (svg, { data, config, styles, annotations }, size) => {
  const columns = Object.keys(data[0]);
  const xKey = pickColumn(data, config?.mappings?.x, [columns[0]]);
  const yKey = pickColumn(data, config?.mappings?.y, [columns[1]]);
  const groupKey = pickColumn(data, config?.mappings?.color, []);
  if (!xKey || !yKey) return drawMessage(svg, size, "Choose the columns for the x and y axis.");

  // The original row stays in the point, so that a pinned label can find it by any column.
  const rows = data.filter((row) => readMeasurement(row[xKey]) && readMeasurement(row[yKey]));
  const points = rows.map((row) => ({ ...row, [xKey]: readMeasurement(row[xKey])!.value, [yKey]: readMeasurement(row[yKey])!.value }));
  if (points.length === 0) return drawMessage(svg, size, "Choose two columns with numbers.");

  const groupOf = (row: any) => (groupKey && readLabel(row[groupKey])) || "";
  const groups = orderNames([...new Set(points.map(groupOf))], styles?.nameOrder?.color);
  const colorOf = groupColor(styles);
  const color = new Map(groups.map((label, i) => [label, colorOf(label, i)]));
  const legend = styles?.groupColors ? [] : groups.filter((label) => label).map((label) => ({ label, color: color.get(label)! }));

  const [xValues, yValues] = [xKey, yKey].map((column) => points.map((point) => point[column] as number));
  const xAxis = planAxis("x", styles, { column: xKey, values: xValues, domain: includeCutoff("x", xValues, styles) });
  const yAxis = planAxis("y", styles, { column: yKey, values: yValues, domain: includeCutoff("y", yValues, styles) });
  const problem = xAxis.problem ?? yAxis.problem;
  if (problem) return drawMessage(svg, size, problem);
  const isShown = (point: (typeof points)[number]) => !xAxis.isOutside(point[xKey]) && !yAxis.isOutside(point[yKey]);
  const shown = points.filter(isShown);

  const frame = createFrame(svg, size, styles, {
    legend,
    notes: [
      describeUnusableRows(data.length - rows.length, [xKey, yKey]),
      describeLimits(rows, [xKey, yKey], "drawn"),
      describeOutside(xValues.filter(xAxis.isOutside).length, "x"),
      describeOutside(yValues.filter(yAxis.isOutside).length, "y"),
    ],
  });
  const { g, innerWidth, innerHeight } = frame;
  const x = xAxis.createScale([0, innerWidth]);
  const y = yAxis.createScale([innerHeight, 0]);

  drawGrid(frame, y, styles, config);
  drawXAxis(frame, d3.axisBottom(x), xKey, styles);
  drawYAxis(frame, d3.axisLeft(y), yKey, styles);
  const marks = g.selectAll("circle")
    .data(shown)
    .join("circle")
    .attr("cx", (point) => x(point[xKey]))
    .attr("cy", (point) => y(point[yKey]))
    .attr("r", styles?.pointRadius ?? 4)
    .attr("fill", (point) => color.get(groupOf(point))!)
    .attr("opacity", styles?.pointOpacity ?? 0.8);
  connectMarks(marks, rows.filter((_, i) => isShown(points[i])));

  drawUserLimits(frame, styles, { x, y });
  drawLegend(frame, styles);
  renderAnnotations(g, annotations, {
    xScale: x, yScale: y, innerWidth, innerHeight, data: shown, xKey, yKey, labelKey: pickColumn(points, config?.mappings?.label, ["label"]),
  });
  drawTitles(svg, frame, size.width, styles, config);
};

export function ScatterPlot(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
