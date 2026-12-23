"use client";

import React from "react";
import * as d3 from "d3";
import type { FigureAnnotation } from "@/lib/figures/types";
import { pickColumn, readLabel, readNumber } from "@/lib/charts/values";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import {
  CHART_COLORS, categoryRotation, createFrame, drawGrid, drawMessage, drawTitles, drawUserLimits, drawXAxis, drawYAxis, xAxisHeight,
} from "../chart-frame";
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

const draw: DrawChart = (svg, { data, config, styles, annotations }, size) => {
  const columns = Object.keys(data[0]);
  const xKey = pickColumn(data, config?.mappings?.x, [columns[0]]);
  const yKey = pickColumn(data, config?.mappings?.y, [columns[1]]);
  if (!xKey || !yKey) return drawMessage(svg, size, "Choose the columns for category and value.");

  const points = data.flatMap((row) => {
    const x = readLabel(row[xKey]);
    const y = readNumber(row[yKey]);
    return x === null || y === null ? [] : [{ x, y }];
  });
  if (points.length === 0) return drawMessage(svg, size, `Choose another value column: "${yKey}" has no numbers.`);

  // Several rows of one category would be drawn on top of each other, so the bar shows their mean.
  const bars = [...d3.group(points, (point) => point.x)].map(([x, list]) => ({ x, y: d3.mean(list, (p) => p.y)! }));
  const names = bars.map((bar) => bar.x);
  const rotation = categoryRotation(names, size.width);
  const frame = createFrame(svg, size, styles, { bottom: xAxisHeight(names, rotation) });
  const { g, innerWidth, innerHeight } = frame;

  const shown = [0, ...bars.map((bar) => bar.y)];
  if (styles?.showThresholds && styles.thresholdY !== undefined) shown.push(styles.thresholdY * 1.1);
  const x = d3.scaleBand().domain(names).range([0, innerWidth]).padding(0.25);
  const y = d3.scaleLinear().domain(d3.extent(shown) as [number, number]).nice().range([innerHeight, 0]);

  drawGrid(frame, y, styles, config);
  drawXAxis(frame, d3.axisBottom(x), xKey, styles, rotation);
  drawYAxis(frame, d3.axisLeft(y), bars.length < points.length ? `Mean ${yKey}` : yKey, styles);

  const colors: string[] = styles?.colors?.length ? styles.colors : CHART_COLORS;
  g.selectAll(".bar")
    .data(bars)
    .join("rect")
    .attr("class", "bar")
    .attr("x", (bar) => x(bar.x)!)
    .attr("y", (bar) => y(Math.max(0, bar.y)))
    .attr("width", x.bandwidth())
    .attr("height", (bar) => Math.abs(y(bar.y) - y(0)))
    .attr("rx", styles?.barRadius ?? 3)
    .attr("fill", (_, i) => colors[i % colors.length])
    .attr("opacity", styles?.pointOpacity ?? 1);

  if (y.domain()[0] < 0) {
    g.append("line").attr("x2", innerWidth).attr("y1", y(0)).attr("y2", y(0)).attr("stroke", "#4B5563");
  }
  drawUserLimits(frame, styles, { y });
  renderAnnotations(g, annotations, { xScale: x, yScale: y, innerWidth, innerHeight, data: bars, xKey: "x", yKey: "y" });
  drawTitles(svg, frame, size.width, styles, config);
};

export function BarChart(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
