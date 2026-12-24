"use client";

import React from "react";
import * as d3 from "d3";
import { BODY_FONT } from "@/lib/charts/fonts";
import { describeUnusedValues } from "@/lib/charts/left-out";
import { readMatrix, type Matrix } from "@/lib/charts/matrix";
import { orderNames } from "@/lib/charts/name-order";
import { pickColumn } from "@/lib/charts/values";
import type { EditorStyles } from "@/lib/figures/types";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import { createFrame, drawMessage, drawTitles, groupColor, type Frame } from "../chart-frame";
import { drawLegend, legendRoom, placeAbove } from "../chart-legend";
import { textWidth } from "../chart-notes";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

const FEWEST_AXES = 3;
const MOST_RINGS = 5;
/** The numbers of rings that are closer together than this cover each other. */
const SMALLEST_RING_DISTANCE = 20;
const LABEL_DISTANCE = 14;
const SIDE_MARGIN = 8;
/** Corners with a smaller sideways part than this are at the top or bottom. */
const CENTRED_NAME = 0.3;

/** The place of a value on one of the axes. The first axis points up, the others follow clockwise. */
type Place = (value: number, axis: number) => [number, number];

function drawRings(g: Frame["g"], scale: d3.ScaleLinear<number, number>, ringCount: number, axisCount: number, place: Place, styles?: EditorStyles) {
  const rings = g.append("g").attr("class", "grid-levels");
  const format = scale.tickFormat(ringCount);
  for (const level of scale.ticks(ringCount).slice(1)) {
    rings
      .append("polygon")
      .attr("points", d3.range(axisCount).map((axis) => place(level, axis).join(",")).join(" "))
      .attr("fill", "none")
      .attr("stroke", styles?.gridColor || "#E5E7EB")
      .attr("stroke-dasharray", styles?.gridStyle === "solid" ? "none" : "3,3");
    rings
      .append("text")
      .attr("x", 4)
      .attr("y", place(level, 0)[1] + 3)
      .attr("font-family", styles?.fontFamily || BODY_FONT)
      .attr("font-size", styles?.yTickFontSize || 10)
      .attr("fill", styles?.yTickColor || "#6B7280")
      .text(format(level));
  }
}

function drawAxes(g: Frame["g"], names: string[], largest: number, place: Place, fontSize: number, styles?: EditorStyles) {
  const axes = g.append("g").attr("class", "axis-spokes");
  names.forEach((name, axis) => {
    const [x, y] = place(largest, axis);
    const length = Math.hypot(x, y);
    const [right, down] = [x / length, y / length];
    axes.append("line").attr("x2", x).attr("y2", y).attr("stroke", "#D1D5DB");
    axes
      .append("text")
      .attr("x", x + right * LABEL_DISTANCE)
      .attr("y", y + down * LABEL_DISTANCE)
      .attr("text-anchor", Math.abs(right) < CENTRED_NAME ? "middle" : right > 0 ? "start" : "end")
      .attr("dominant-baseline", "middle")
      .attr("font-family", styles?.fontFamily || BODY_FONT)
      .attr("font-size", fontSize)
      .attr("font-weight", "600")
      .attr("fill", styles?.xTickColor || "#374151")
      .text(name);
  });
}

/** Draws one shape for each group. An axis without a value gets no dot: a dot in the centre would mean a measured 0. */
function drawShapes(g: Frame["g"], { rows, values }: Matrix, place: Place, styles?: EditorStyles) {
  const colorOf = groupColor(styles);
  const shapes = g.append("g").attr("class", "radar-series");
  rows.forEach((name, i) => {
    const color = colorOf(name, i);
    const corners = values[i].flatMap((value, axis) => (value === null ? [] : [place(value, axis)]));
    shapes
      .append("path")
      .attr("d", d3.line().curve(d3.curveLinearClosed)(corners))
      .attr("fill", color)
      .attr("fill-opacity", 0.2)
      .attr("stroke", color)
      .attr("stroke-width", styles?.lineWidth || 2);
    shapes
      .append("g")
      .selectAll("circle")
      .data(corners)
      .join("circle")
      .attr("cx", ([x]) => x)
      .attr("cy", ([, y]) => y)
      .attr("r", 3.5)
      .attr("fill", color)
      .attr("stroke", "#FFFFFF");
  });
}

/** The largest radius with which the web and the names at its corners fit into a plot of this size. */
function findRadius(width: number, height: number, names: string[], fontSize: number): number {
  const byWidth = names.map((name, axis) => {
    const right = Math.abs(Math.sin((axis / names.length) * 2 * Math.PI));
    // A name at the top or bottom stands centred over its corner, the others start there.
    if (right < CENTRED_NAME) return Infinity;
    return (width / 2 - textWidth([name], fontSize)) / right - LABEL_DISTANCE;
  });
  return Math.max(20, Math.min(...byWidth, height / 2 - LABEL_DISTANCE - fontSize));
}

const draw: DrawChart = (svg, { data, config, styles, annotations }, size) => {
  const mappings = config?.mappings;
  const axisKey = pickColumn(data, mappings?.axis, ["axis", "metric"]);
  const seriesKey = pickColumn(data, mappings?.series, ["series", "method", "model"]);
  const valueKey = pickColumn(data, mappings?.value, ["value", "score"]);
  if (!axisKey || !seriesKey || !valueKey) return drawMessage(svg, size, "Choose the columns for metric, group and value.");

  const table = readMatrix(data, { row: seriesKey, col: axisKey, value: valueKey });
  const order = orderNames(d3.range(table.rows.length), styles?.nameOrder?.series, (index) => table.rows[index]);
  const matrix = { ...table, rows: order.map((index) => table.rows[index]), values: order.map((index) => table.values[index]) };
  const numbers = matrix.values.flat().filter((value) => value !== null);
  if (numbers.length === 0) return drawMessage(svg, size, `Choose another value column: "${valueKey}" has no numbers.`);
  if (matrix.cols.length < FEWEST_AXES) return drawMessage(svg, size, `A radar chart needs at least ${FEWEST_AXES} distinct metrics.`);
  if (d3.min(numbers)! < 0) return drawMessage(svg, size, "A radar chart cannot show values below 0. A bar chart can.");

  const colorOf = groupColor(styles);
  const empty = matrix.rows.filter((_, i) => matrix.values[i].every((value) => value === null));
  const legend = styles?.groupColors ? [] : matrix.rows.map((label, i) => ({
    label: empty.includes(label) ? `${label} (no values)` : label, color: colorOf(label, i),
  }));
  // There are no axis titles. The web is in the middle, and its names decide how much space they need at the sides.
  const margins = { marginLeft: SIDE_MARGIN, marginRight: SIDE_MARGIN, marginBottom: styles?.marginBottom ?? 15 };
  const fontSize = styles?.xTickFontSize || 11;
  // The legend goes where it leaves the larger web: at the side of a wide figure, and above the web in a narrow one.
  const plotWidth = size.width - margins.marginLeft - margins.marginRight;
  const plotHeight = size.height - (styles?.marginTop ?? 45) - margins.marginBottom;
  const besideWidth = Math.min(plotWidth, size.width - margins.marginLeft - legendRoom(legend, size.width, margins.marginLeft));
  const aboveHeight = plotHeight - placeAbove(legend, size.width).height;
  const frame = createFrame(svg, size, { ...styles, ...margins }, {
    legend,
    isLegendAbove: findRadius(plotWidth, aboveHeight, matrix.cols, fontSize) > findRadius(besideWidth, plotHeight, matrix.cols, fontSize),
    // The shared legend of a composed figure names only groups with values.
    notes: [
      matrix.isAveraged ? "Mean of repeated values" : "",
      styles?.groupColors && empty.length ? `No values: ${empty.join(", ")}` : "",
      ...describeUnusedValues(data, { values: [valueKey], names: [axisKey, seriesKey] }, "a metric or group name"),
    ],
  });
  const { g, innerWidth, innerHeight } = frame;

  const radius = findRadius(innerWidth, innerHeight, matrix.cols, fontSize);
  const ringCount = Math.max(2, Math.min(MOST_RINGS, Math.floor(radius / SMALLEST_RING_DISTANCE)));
  // Scores and rates end at 1, so their scale does the same.
  const scale = d3.scaleLinear().domain([0, Math.max(1, d3.max(numbers)!)]).nice(ringCount).range([0, radius]);
  const place: Place = (value, axis) => d3.pointRadial((axis / matrix.cols.length) * 2 * Math.PI, scale(value));

  const center = g.append("g").attr("transform", `translate(${innerWidth / 2},${innerHeight / 2})`);
  if (styles?.showGrid !== false && config?.showGrid !== false) drawRings(center, scale, ringCount, matrix.cols.length, place, styles);
  drawAxes(center, matrix.cols, scale.domain()[1], place, fontSize, styles);
  drawShapes(center, matrix, place, styles);

  drawLegend(frame, styles);
  renderAnnotations(g, annotations, { xScale: scale, yScale: scale, innerWidth, innerHeight });
  drawTitles(svg, frame, size.width, styles, config);
};

export function RadarChart(props: ChartProps) {
  const svgRef = useChart(props, draw, { width: 500, height: 450 });
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
