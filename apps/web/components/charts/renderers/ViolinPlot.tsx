"use client";

import React from "react";
import * as d3 from "d3";
import { describeUnusedValues } from "@/lib/charts/left-out";
import { boxSummary, densityCurve } from "@/lib/charts/statistics";
import { pickColumn, readLabel, readNumber } from "@/lib/charts/values";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import {
  categoryRotation, createFrame, drawGrid, drawMessage, drawTitles, drawXAxis, drawYAxis, groupColor, xAxisHeight, type Frame,
} from "../chart-frame";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

/** With fewer values an outline would show a shape that the data cannot support. */
const MIN_VALUES_FOR_OUTLINE = 3;

function drawViolin(g: Frame["g"], values: number[], y: d3.ScaleLinear<number, number>, center: number, maxWidth: number, color: string, opacity = 0.8) {
  const curve = values.length >= MIN_VALUES_FOR_OUTLINE ? densityCurve(values) : [];
  if (curve.length === 0) {
    g.append("g")
      .selectAll("circle")
      .data(values)
      .join("circle")
      .attr("class", "small-group-point")
      .attr("cx", center)
      .attr("cy", (value) => y(value))
      .attr("r", 4)
      .attr("fill", color)
      .attr("fill-opacity", opacity);
    return;
  }

  const halfWidth = d3.scaleLinear().domain([0, d3.max(curve, (p) => p.density)!]).range([0, maxWidth / 2]);
  g.append("path")
    .attr("class", "violin")
    .attr("fill", color)
    .attr("fill-opacity", opacity)
    .attr("stroke", color)
    .attr("stroke-width", 1.5)
    .attr("d", d3.area<(typeof curve)[number]>()
      .x0((p) => center - halfWidth(p.density))
      .x1((p) => center + halfWidth(p.density))
      .y((p) => y(p.value))(curve));

  const { q1, median, q3 } = boxSummary(values);
  g.append("rect")
    .attr("x", center - 3)
    .attr("y", y(q3))
    .attr("width", 6)
    .attr("height", Math.max(2, y(q1) - y(q3)))
    .attr("fill", "#111827");
  g.append("circle")
    .attr("cx", center)
    .attr("cy", y(median))
    .attr("r", 3)
    .attr("fill", "#FFFFFF")
    .attr("stroke", "#111827")
    .attr("stroke-width", 1.5);
}

const draw: DrawChart = (svg, { data, config, styles, annotations }, size) => {
  const groupKey = pickColumn(data, config?.mappings?.group, ["group", "category"]);
  const valueKey = pickColumn(data, config?.mappings?.value, ["value"]);
  if (!groupKey || !valueKey) {
    drawMessage(svg, size, "Choose the columns for group and value.");
    return;
  }

  const points = data.flatMap((row) => {
    const x = readLabel(row[groupKey]);
    const y = readNumber(row[valueKey]);
    return x === null || y === null ? [] : [{ x, y }];
  });
  if (points.length === 0) {
    drawMessage(svg, size, `Choose another value column: "${valueKey}" has no numbers.`);
    return;
  }

  const groups = [...d3.group(points, (point) => point.x)];
  const names = groups.map(([name]) => name);
  const rotation = categoryRotation(names, size.width);
  const frame = createFrame(svg, size, styles, {
    bottom: xAxisHeight(names, rotation), notes: describeUnusedValues(data, { values: [valueKey], names: [groupKey] }),
  });
  const { g, innerWidth, innerHeight } = frame;
  const x = d3.scaleBand().domain(names).range([0, innerWidth]).padding(0.15);
  const y = d3.scaleLinear().domain(d3.extent(points, (p) => p.y) as [number, number]).nice().range([innerHeight, 0]);

  drawGrid(frame, y, styles, config);
  drawXAxis(frame, d3.axisBottom(x), groupKey, styles, rotation);
  drawYAxis(frame, d3.axisLeft(y), valueKey, styles);

  const colorOf = groupColor(styles);
  groups.forEach(([name, list], i) =>
    drawViolin(g, list.map((p) => p.y), y, x(name)! + x.bandwidth() / 2, x.bandwidth(), colorOf(name, i), styles?.pointOpacity)
  );

  renderAnnotations(g, annotations, { xScale: x, yScale: y, innerWidth, innerHeight, data: points, xKey: "x", yKey: "y" });
  drawTitles(svg, frame, size.width, styles, config);
};

export function ViolinPlot(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
