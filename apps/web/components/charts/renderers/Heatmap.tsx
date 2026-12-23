"use client";

import React from "react";
import * as d3 from "d3";
import { pickColumn, readLabel, readNumber } from "@/lib/charts/values";
import { createFrame, drawMessage, drawTitles, drawXAxis, drawYAxis, textWidth, xAxisHeight, type Frame } from "../chart-frame";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

/** One line of a cluster tree. x runs along the matrix and y away from it, both from 0 to 1. */
interface TreeSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function drawTree(g: Frame["g"], className: string, segments: TreeSegment[] | undefined, toPoint: (x: number, y: number) => [number, number]) {
  if (!segments?.length) return;
  const tree = g.append("g").attr("class", className);
  for (const { x1, y1, x2, y2 } of segments) {
    const [fromX, fromY] = toPoint(x1, y1);
    const [toX, toY] = toPoint(x2, y2);
    tree.append("line")
      .attr("x1", fromX).attr("y1", fromY).attr("x2", toX).attr("y2", toY)
      .attr("stroke", "#4B5563")
      .attr("stroke-width", 1.2);
  }
}

/** Shows which colour stands for which value. The bar is made of steps, which every export format supports. */
function drawColorLegend({ g, innerWidth, innerHeight }: Frame, color: d3.ScaleSequential<string>, title: string) {
  const [low, high] = color.domain();
  const height = Math.min(120, innerHeight);
  const steps = 40;
  const legend = g.append("g").attr("class", "color-legend").attr("transform", `translate(${innerWidth + 18},14)`);
  for (let i = 0; i < steps; i++) {
    legend.append("rect")
      .attr("y", (height * i) / steps)
      .attr("width", 10)
      .attr("height", height / steps + 0.5)
      .attr("fill", color(high - ((high - low) * i) / (steps - 1)));
  }
  legend.append("text").attr("y", -5).attr("font-family", "DM Sans, sans-serif").attr("font-size", 10).attr("fill", "#374151").text(title);
  legend.append("g")
    .attr("transform", "translate(10,0)")
    .call(d3.axisRight(d3.scaleLinear().domain([low, high]).range([height, 0])).ticks(4).tickSize(3));
}

const draw: DrawChart = (svg, { data, config, styles }, size) => {
  const mappings = config?.mappings;
  const rowKey = pickColumn(data, mappings?.row, ["row", "gene"]);
  const colKey = pickColumn(data, mappings?.col, ["col", "sample"]);
  const valueKey = pickColumn(data, mappings?.value, ["value"]);
  if (!rowKey || !colKey || !valueKey) {
    drawMessage(svg, size, "Choose the columns for rows, columns and values.");
    return;
  }

  const cells = data.flatMap((record) => {
    const row = readLabel(record[rowKey]);
    const col = readLabel(record[colKey]);
    const value = readNumber(record[valueKey]);
    return row === null || col === null || value === null ? [] : [{ row, col, value }];
  });
  if (cells.length === 0) {
    drawMessage(svg, size, `Choose another value column: "${valueKey}" has no numbers.`);
    return;
  }

  const rows: string[] = config?.rowOrder ?? [...new Set(cells.map((cell) => cell.row))];
  const cols: string[] = config?.colOrder ?? [...new Set(cells.map((cell) => cell.col))];
  const frame = createFrame(svg, size, styles, {
    left: textWidth(rows) + 32,
    right: 80,
    bottom: xAxisHeight(cols, -45),
  });
  const { g, innerWidth, innerHeight, margin } = frame;
  const x = d3.scaleBand().domain(cols).range([0, innerWidth]).padding(0.05);
  const y = d3.scaleBand().domain(rows).range([0, innerHeight]).padding(0.05);
  const color = d3
    .scaleSequential(d3.interpolateRgb(styles?.colors?.[0] || "#0D7377", styles?.colors?.[1] || "#E07A5F"))
    .domain(d3.extent(cells, (cell) => cell.value) as [number, number]);

  const colTreeHeight = Math.min(margin.top - 10, 40);
  const rowTreeWidth = Math.min(margin.left - 15, 45);
  drawTree(g, "heatmap-col-dendrogram", config?.colDendrogram, (along, away) => [along * innerWidth, -away * colTreeHeight]);
  drawTree(g, "heatmap-row-dendrogram", config?.rowDendrogram, (along, away) => [-away * rowTreeWidth, along * innerHeight]);

  drawXAxis(frame, d3.axisBottom(x).tickSize(0), colKey, styles, -45);
  drawYAxis(frame, d3.axisLeft(y).tickSize(0), rowKey, styles);
  g.selectAll(".cell")
    .data(cells)
    .join("rect")
    .attr("class", "cell")
    .attr("x", (cell) => x(cell.col) ?? 0)
    .attr("y", (cell) => y(cell.row) ?? 0)
    .attr("rx", Math.min(3, x.bandwidth() / 4))
    .attr("width", x.bandwidth())
    .attr("height", y.bandwidth())
    .attr("fill", (cell) => color(cell.value));

  drawColorLegend(frame, color, valueKey);
  drawTitles(svg, frame, size.width, styles, config);
};

export function Heatmap(props: ChartProps) {
  const svgRef = useChart(props, draw, { width: 650, height: 450 });
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
