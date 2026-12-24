"use client";

import React from "react";
import * as d3 from "d3";
import { BODY_FONT } from "@/lib/charts/fonts";
import { describeUnusedValues } from "@/lib/charts/left-out";
import { orderNames } from "@/lib/charts/name-order";
import { pickColumn, readLabel, readNumber, type Row } from "@/lib/charts/values";
import type { EditorStyles } from "@/lib/figures/types";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import {
  categoryRotation, createFrame, drawGrid, drawMessage, drawTitles, drawXAxis, drawYAxis, groupColor, xAxisHeight,
  type Frame,
} from "../chart-frame";
import { textWidth } from "../chart-notes";
import { drawLegend, legendRoom } from "../chart-legend";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

interface Part {
  category: string;
  segment: string;
  value: number;
}

/** One piece of a bar, from the value "from" to the value "to". */
interface Piece {
  category: string;
  segment: string;
  from: number;
  to: number;
}

function readParts(data: Row[], keys: { category: string; segment: string; value: string }): Part[] {
  return data.flatMap((row) => {
    const category = readLabel(row[keys.category]);
    const segment = readLabel(row[keys.segment]);
    const value = readNumber(row[keys.value]);
    // A part of a whole cannot be negative.
    return category === null || segment === null || value === null || value < 0 ? [] : [{ category, segment, value }];
  });
}

/** Puts the parts of each category on top of each other. Several rows for the same part are added together. */
function stackParts(parts: Part[], segments: string[], asPercent: boolean): Piece[] {
  const sums = d3.rollup(parts, (list) => d3.sum(list, (part) => part.value), (part) => part.category, (part) => part.segment);
  return [...sums].flatMap(([category, bySegment]) => {
    const total = d3.sum(bySegment.values());
    const factor = asPercent && total > 0 ? 100 / total : 1;
    let top = 0;
    return segments.map((segment) => {
      const from = top;
      top += (bySegment.get(segment) ?? 0) * factor;
      return { category, segment, from, to: top };
    });
  });
}

/** White text on dark colours and dark text on light ones (brightness after the standard ITU-R BT.709). */
function textColorOn(background: string): string {
  const color = d3.color(background)?.rgb();
  if (!color) return "#1F2937";
  return (0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b) / 255 > 0.55 ? "#1F2937" : "#FFFFFF";
}

function drawPieces(
  g: Frame["g"], pieces: Piece[], x: d3.ScaleBand<string>, y: d3.ScaleLinear<number, number>,
  look: { color: (segment: string) => string; unit: string; styles?: EditorStyles }
) {
  const height = (piece: Piece) => y(piece.from) - y(piece.to);
  const share = (piece: Piece) => `${Math.round(piece.to - piece.from)}${look.unit}`;
  const bars = g.append("g").attr("class", "stacked-series");
  bars
    .selectAll("rect")
    .data(pieces)
    .join("rect")
    .attr("x", (piece) => x(piece.category)!)
    .attr("y", (piece) => y(piece.to))
    .attr("width", x.bandwidth())
    .attr("height", height)
    .attr("fill", (piece) => look.color(piece.segment))
    .attr("stroke", "#FFFFFF")
    .attr("stroke-width", 0.75);
  bars
    .selectAll("text")
    .data(pieces.filter((piece) => height(piece) > 16 && textWidth([share(piece)], 10) + 4 <= x.bandwidth()))
    .join("text")
    .attr("x", (piece) => x(piece.category)! + x.bandwidth() / 2)
    .attr("y", (piece) => (y(piece.from) + y(piece.to)) / 2 + 3.5)
    .attr("text-anchor", "middle")
    .attr("font-family", look.styles?.fontFamily || BODY_FONT)
    .attr("font-size", 10)
    .attr("font-weight", "600")
    .attr("fill", (piece) => textColorOn(look.color(piece.segment)))
    .text(share);
}

const draw: DrawChart = (svg, { data, config, styles, annotations }, size) => {
  const mappings = config?.mappings;
  const category = pickColumn(data, mappings?.category, ["category", "cohort", "group"]);
  const segment = pickColumn(data, mappings?.segment, ["segment", "class", "consequence"]);
  const value = pickColumn(data, mappings?.value, ["value", "count", "proportion"]);
  if (!category || !segment || !value) return drawMessage(svg, size, "Choose the columns for group, component and count.");

  const parts = readParts(data, { category, segment, value });
  if (parts.length === 0) return drawMessage(svg, size, `Choose another value column: "${value}" has no usable numbers.`);

  const asPercent = config?.normalized !== false;
  const segments = orderNames([...new Set(parts.map((part) => part.segment))], styles?.nameOrder?.[segment === category ? "category" : "segment"]);
  const pieces = stackParts(parts, segments, asPercent);
  const names = orderNames([...new Set(parts.map((part) => part.category))], styles?.nameOrder?.category);
  const colorOf = groupColor(styles);
  const color = (name: string) => colorOf(name, segments.indexOf(name));
  const legend = styles?.groupColors ? [] : segments.map((label) => ({ label, color: color(label) }));

  // Without this note, a percentage could look complete although a part of the whole is unknown.
  const possible = data.filter((row) => (readNumber(row[value]) ?? 0) >= 0);
  const negative = data.length - possible.length;
  const rotation = categoryRotation(names, size.width - legendRoom(legend, size.width, styles?.marginLeft ?? 65));
  const frame = createFrame(svg, size, styles, {
    bottom: xAxisHeight(names, rotation), legend,
    notes: [
      negative > 0 ? `${negative} ${negative === 1 ? "row with a negative value is" : "rows with a negative value are"} left out` : "",
      ...describeUnusedValues(possible, { values: [value], names: [category, segment] }, "a group or component name"),
    ],
  });
  const { g, innerWidth, innerHeight } = frame;
  const x = d3.scaleBand().domain(names).range([0, innerWidth]).padding(0.35);
  const largest = asPercent ? 100 : d3.max(pieces, (piece) => piece.to) || 1;
  const y = d3.scaleLinear().domain([0, largest]).nice().range([innerHeight, 0]);
  const unit = asPercent ? "%" : "";

  drawGrid(frame, y, styles, config);
  drawXAxis(frame, d3.axisBottom(x).tickSizeOuter(0), category, styles, rotation);
  drawYAxis(frame, d3.axisLeft(y).tickFormat((tick) => `${tick}${unit}`), asPercent ? "Proportion (%)" : `Total ${value}`, styles);
  drawPieces(g, pieces, x, y, { color, unit, styles });
  drawLegend(frame, styles);

  renderAnnotations(g, annotations, { xScale: x, yScale: y, innerWidth, innerHeight, data, xKey: category, yKey: value });
  drawTitles(svg, frame, size.width, styles, config);
};

export function CompositionBreakdown(props: ChartProps) {
  const svgRef = useChart(props, draw, { width: 600, height: 450 });
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
