"use client";

import React from "react";
import * as d3 from "d3";
import { testBrackets } from "@/lib/charts/bracket-tests";
import { comparedInOrder } from "@/lib/charts/compared-groups";
import { describeUnusedValues } from "@/lib/charts/left-out";
import { boxSummary, type BoxSummary } from "@/lib/charts/statistics";
import { orderNames } from "@/lib/charts/name-order";
import { describeLogSummary, describeOutside, includeCutoff, planAxis, type ValueScale } from "@/lib/charts/value-axis";
import { pickColumn, readLabel, readNumber } from "@/lib/charts/values";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import {
  categoryRotation, createFrame, drawGrid, drawMessage, drawTitles, drawUserLimits, drawXAxis, drawYAxis, groupColor, plotArea, xAxisHeight,
  type Frame,
} from "../chart-frame";
import { drawSingleValues } from "../single-values";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

const LINE_COLOR = "#374151";

function drawBox(
  g: Frame["g"], { q1, median, q3, low, high }: BoxSummary, y: ValueScale, center: number,
  look: { width: number; radius: number; color: string }
) {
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
}

/** Every value as a point, or only the values that are far away from the box. */
function drawPoints(g: Frame["g"], values: number[], y: ValueScale, center: number, width: number, showAll: boolean) {
  if (showAll) return drawSingleValues(g, values, y, center, width);
  g.append("g").selectAll(".outlier")
    .data(values)
    .join("circle")
    .attr("class", "outlier")
    .attr("cx", center)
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

  const groups = orderNames([...d3.group(points, (point) => point.x)], styles?.nameOrder?.x, ([name]) => name);
  const names = groups.map(([name]) => name);
  const allValues = points.map((point) => point.y);
  const axis = planAxis("y", styles, { column: yKey, values: allValues, domain: includeCutoff("y", allValues, styles) });
  if (axis.problem) return drawMessage(svg, size, axis.problem);
  const rotation = categoryRotation(names, size.width);
  const tested = testBrackets(annotations, comparedInOrder(names, data, { names: [xKey], value: yKey }, styles?.testSubject), styles);
  const frame = createFrame(svg, size, styles, {
    bottom: xAxisHeight(names, rotation), 
    notes: [
      ...describeUnusedValues(data, { values: [yKey], names: [xKey] }),
      axis.isLog ? describeLogSummary("Quartiles and whiskers") : "",
      describeOutside(allValues.filter(axis.isOutside).length, "y", true),
      ...tested.notes,
    ],
  });
  const { g, innerWidth, innerHeight } = frame;
  const x = d3.scaleBand().domain(names).range([0, innerWidth]).padding(0.2);
  const y = axis.createScale([innerHeight, 0]);

  drawGrid(frame, y, styles, config);
  drawXAxis(frame, d3.axisBottom(x), xKey, styles, rotation);
  drawYAxis(frame, d3.axisLeft(y), yKey, styles);

  const colorOf = groupColor(styles);
  const width = Math.min(40, x.bandwidth());
  const area = plotArea(frame, axis.hasLimits);
  groups.forEach(([name, list], i) => {
    const values = list.map((p) => p.y);
    const center = x(name)! + x.bandwidth() / 2;
    const summary = boxSummary(values, axis.isLog);
    drawBox(area, summary, y, center, { width, radius: styles?.barRadius ?? 2, color: colorOf(name, i) });
    const pointValues = styles?.showPoints ? values : summary.outliers;
    drawPoints(g, pointValues.filter((value) => !axis.isOutside(value)), y, center, width, Boolean(styles?.showPoints));
  });

  drawUserLimits(frame, styles, { y });
  renderAnnotations(g, tested.annotations, { xScale: x, yScale: y, innerWidth, innerHeight, data: points, xKey: "x", yKey: "y" });
  drawTitles(svg, frame, size.width, styles, config);
};

export function BoxPlot(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
