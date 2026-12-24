"use client";

import React from "react";
import * as d3 from "d3";
import { describeLimits, describeUnusableRows } from "@/lib/charts/left-out";
import { readMeasurement } from "@/lib/charts/limits";
import { pickColumn, readLabel } from "@/lib/charts/values";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import {
  createFrame, drawGrid, drawLegend, drawMessage, drawTitles, drawUserLimits, drawXAxis, drawYAxis, groupColor, legendWidth,
} from "../chart-frame";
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
  const groups = [...new Set(points.map(groupOf))];
  const colorOf = groupColor(styles);
  const color = new Map(groups.map((label, i) => [label, colorOf(label, i)]));
  const legend = styles?.groupColors ? [] : groups.filter((label) => label).map((label) => ({ label, color: color.get(label)! }));

  const frame = createFrame(svg, size, styles, {
    right: legend.length ? legendWidth(groups) : 0,
    notes: [describeUnusableRows(data.length - rows.length, [xKey, yKey]), describeLimits(rows, [xKey, yKey], "drawn")],
  });
  const { g, innerWidth, innerHeight } = frame;
  const x = d3.scaleLinear().domain(d3.extent(points, (p) => p[xKey]) as [number, number]).nice().range([0, innerWidth]);
  const y = d3.scaleLinear().domain(d3.extent(points, (p) => p[yKey]) as [number, number]).nice().range([innerHeight, 0]);

  drawGrid(frame, y, styles, config);
  drawXAxis(frame, d3.axisBottom(x), xKey, styles);
  drawYAxis(frame, d3.axisLeft(y), yKey, styles);
  const marks = g.selectAll("circle")
    .data(points)
    .join("circle")
    .attr("cx", (point) => x(point[xKey]))
    .attr("cy", (point) => y(point[yKey]))
    .attr("r", styles?.pointRadius ?? 4)
    .attr("fill", (point) => color.get(groupOf(point))!)
    .attr("opacity", styles?.pointOpacity ?? 0.8);
  connectMarks(marks, rows);

  drawUserLimits(frame, styles, { x, y });
  drawLegend(frame, legend, styles);
  renderAnnotations(g, annotations, {
    xScale: x, yScale: y, innerWidth, innerHeight, data: points, xKey, yKey, labelKey: pickColumn(points, config?.mappings?.label, ["label"]),
  });
  drawTitles(svg, frame, size.width, styles, config);
};

export function ScatterPlot(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
