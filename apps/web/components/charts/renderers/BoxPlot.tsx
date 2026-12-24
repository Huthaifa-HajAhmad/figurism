"use client";

import React from "react";
import * as d3 from "d3";
import { describeUnusedValues } from "@/lib/charts/left-out";
import { boxSummary } from "@/lib/charts/statistics";
import { pickColumn, readLabel, readNumber } from "@/lib/charts/values";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import {
  categoryRotation, createFrame, drawGrid, drawMessage, drawTitles, drawUserLimits, drawXAxis, drawYAxis, groupColor, xAxisHeight,
  type Frame,
} from "../chart-frame";
import { drawSingleValues } from "../single-values";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

const LINE_COLOR = "#374151";

function drawBox(
  g: Frame["g"], values: number[], y: d3.ScaleLinear<number, number>, center: number,
  look: { width: number; radius: number; color: string; showPoints?: boolean }
) {
  const { q1, median, q3, low, high, outliers } = boxSummary(values);
  const box = g.append("g").attr("class", "box").attr("transform", `translate(${center},0)`);
  const horizontal = (value: number, halfWidth: number, color: string, thickness: number) =>
    box.append("line")
      .attr("x1", -halfWidth).attr("x2", halfWidth)
      .attr("y1", y(value)).attr("y2", y(value))
      .attr("stroke", color)
      .attr("stroke-width", thickness);

  box.append("line").attr("y1", y(low)).attr("y2", y(high)).attr("stroke", LINE_COLOR);
  box.append("rect")
    .attr("x", -look.width / 2)
    .attr("y", y(q3))
    .attr("width", look.width)
    .attr("height", Math.max(1, y(q1) - y(q3)))
    .attr("rx", look.radius)
    .attr("stroke", LINE_COLOR)
    .attr("fill", look.color);
  horizontal(median, look.width / 2, "#FFFFFF", 2);
  horizontal(low, look.width / 4, LINE_COLOR, 1);
  horizontal(high, look.width / 4, LINE_COLOR, 1);

  // The points show the outliers too.
  if (look.showPoints) return drawSingleValues(box, values, y, 0, look.width);
  box.selectAll(".outlier")
    .data(outliers)
    .join("circle")
    .attr("class", "outlier")
    .attr("cy", (value) => y(value))
    .attr("r", 3)
    .attr("fill", "none")
    .attr("stroke", LINE_COLOR);
}

const draw: DrawChart = (svg, { data, config, styles, annotations }, size) => {
  const columns = Object.keys(data[0]);
  const xKey = pickColumn(data, config?.mappings?.x, [columns[0]]);
  const yKey = pickColumn(data, config?.mappings?.y, [columns[1]]);
  if (!xKey || !yKey) return drawMessage(svg, size, "Choose the columns for group and value.");

  const points = data.flatMap((row) => {
    const x = readLabel(row[xKey]);
    const y = readNumber(row[yKey]);
    return x === null || y === null ? [] : [{ x, y }];
  });
  if (points.length === 0) return drawMessage(svg, size, `Choose another value column: "${yKey}" has no numbers.`);

  const groups = [...d3.group(points, (point) => point.x)];
  const names = groups.map(([name]) => name);
  const rotation = categoryRotation(names, size.width);
  const frame = createFrame(svg, size, styles, {
    bottom: xAxisHeight(names, rotation), notes: describeUnusedValues(data, { values: [yKey], names: [xKey] }),
  });
  const { g, innerWidth, innerHeight } = frame;
  const x = d3.scaleBand().domain(names).range([0, innerWidth]).padding(0.2);
  const y = d3.scaleLinear().domain(d3.extent(points, (p) => p.y) as [number, number]).nice().range([innerHeight, 0]);

  drawGrid(frame, y, styles, config);
  drawXAxis(frame, d3.axisBottom(x), xKey, styles, rotation);
  drawYAxis(frame, d3.axisLeft(y), yKey, styles);

  const colorOf = groupColor(styles);
  const width = Math.min(40, x.bandwidth());
  groups.forEach(([name, list], i) =>
    drawBox(g, list.map((p) => p.y), y, x(name)! + x.bandwidth() / 2, {
      width, radius: styles?.barRadius ?? 2, color: colorOf(name, i), showPoints: styles?.showPoints,
    })
  );

  drawUserLimits(frame, styles, { y });
  renderAnnotations(g, annotations, { xScale: x, yScale: y, innerWidth, innerHeight, data: points, xKey: "x", yKey: "y" });
  drawTitles(svg, frame, size.width, styles, config);
};

export function BoxPlot(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
