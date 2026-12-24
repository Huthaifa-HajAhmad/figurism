"use client";

import React from "react";
import * as d3 from "d3";
import { readPathways, USUAL_PATHWAYS, type Pathway } from "@/lib/charts/enrichment";
import { smallestText } from "@/lib/charts/print-scale";
import { describeOutside, planAxis } from "@/lib/charts/value-axis";
import { pickColumn } from "@/lib/charts/values";
import type { EditorStyles } from "@/lib/figures/types";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import { createFrame, drawGrid, drawMessage, drawTitles, drawXAxis, drawYAxis, type Frame } from "../chart-frame";
import { SMALLEST_PLOT } from "../chart-legend";
import { layoutFrame } from "../frame-layout";
import { connectMarks } from "../row-marks";
import { fitSideNames, NAME_LINE } from "../side-names";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";
import { drawDotLegends, planDots } from "./enrichment-marks";

/** The part of the width that the names can use. */
const NAME_ROOM = 0.42;
const NAME_GAP = 10;
/** The space for the title of the y axis. */
const TITLE_ROOM = 24;

interface Columns {
  pathway: string;
  ratio: string;
  size?: string;
  significance?: string;
}

/**
 * Chooses the pathways, their names and the place of the legends. Every row must be high enough for one line of text.
 * The notes above the plot also need height, so the number of rows is known only after a first layout with the notes.
 */
function planRows({ data, styles, journalPreset }: ChartProps, columns: Columns, size: { width: number; height: number }) {
  const smallest = smallestText(journalPreset);
  const layOut = (most: number) => {
    const { pathways, notes, colorTitle } = readPathways(data, columns, most);
    const dots = planDots(pathways, { size: columns.size ?? "", color: colorTitle }, size.width, styles);
    const space = (left: number, ownNotes: string[] = []) => ({
      left: left + NAME_GAP + TITLE_ROOM,
      right: dots.isAbove ? 0 : dots.width,
      top: (styles?.marginTop ?? 45) + (dots.isAbove ? dots.height : 0),
      notes: [...notes, ...ownNotes],
    });
    const { innerHeight } = layoutFrame(size, { ...styles, marginLeft: 0 }, space(0, ["10 names are shortened, because the rows are too low"]));
    return { pathways, dots, space, innerHeight };
  };
  const wanted = Math.max(1, Math.floor(styles?.maxPathways ?? USUAL_PATHWAYS));
  const first = layOut(wanted);
  const roomFor = Math.max(1, Math.floor(first.innerHeight / (smallest * NAME_LINE)));
  const { pathways, dots, space, innerHeight } = first.pathways.length > roomFor ? layOut(roomFor) : first;
  if (pathways.length === 0) return null;

  const width = Math.min(size.width * NAME_ROOM, size.width * (1 - SMALLEST_PLOT) - (dots.isAbove ? 30 : dots.width) - NAME_GAP - TITLE_ROOM);
  const names = fitSideNames(pathways.map(({ name }) => name), { width, rowHeight: innerHeight / pathways.length }, styles?.yTickFontSize || 11, smallest);
  const shortened = names.shortened === 0 ? "" : `${names.shortened === 1 ? "1 name is" : `${names.shortened} names are`} shortened, because the rows are too low`;
  return { pathways, dots, names, space: space(names.width, [shortened]) };
}

/** The ends of the axis, with some space beside the first and the last dot. A ratio above 0 gives no axis below 0. */
function ratioDomain(ratios: number[], isLog: boolean): [number, number] {
  const [low, high] = d3.extent(ratios) as [number, number];
  if (isLog) return [low / 1.15, high * 1.15];
  const space = (high - low || Math.abs(high) || 1) * 0.08;
  return [low >= 0 ? Math.max(0, low - space) : low - space, high + space];
}

/** The y axis with the names. An axis of D3 writes only one line for each name. */
function drawNames(frame: Frame, y: d3.ScaleBand<number>, column: string, names: ReturnType<typeof fitSideNames>, styles?: EditorStyles) {
  drawYAxis(frame, d3.axisLeft(y).tickSize(0).tickPadding(NAME_GAP), column, { ...styles, yTickFontSize: names.fontSize });
  frame.g.selectAll<SVGTextElement, number>(".y-axis .tick text").text(null).attr("dy", null).each(function (index) {
    const lines = names.lines[index];
    const lineHeight = names.fontSize * NAME_LINE;
    const first = names.fontSize * 0.35 - ((lines.length - 1) / 2) * lineHeight;
    d3.select(this).selectAll("tspan").data(lines).join("tspan")
      .attr("x", -NAME_GAP).attr("y", (_, i) => first + i * lineHeight).text((line) => line);
  });
}

const draw: DrawChart = (svg, props, size) => {
  const { data, config, styles, annotations } = props;
  const [pathway, ratio, dotSize, significance] = ["pathway", "ratio", "size", "significance"].map((slot) => pickColumn(data, config?.mappings?.[slot], []));
  if (!pathway || !ratio) return drawMessage(svg, size, "Choose the columns for the pathway and its gene ratio or score.");

  const plan = planRows(props, { pathway, ratio, size: dotSize, significance }, size);
  if (!plan) return drawMessage(svg, size, `Choose another column: "${ratio}" has no numbers or ratios such as 12/345.`);
  const { pathways, dots, names, space } = plan;

  const ratios = pathways.map((item) => item.ratio);
  const axis = planAxis("x", styles, { column: ratio, values: ratios, domain: ratioDomain(ratios, styles?.xScale === "log") });
  if (axis.problem) return drawMessage(svg, size, axis.problem);
  const isShown = (item: Pathway) => !axis.isOutside(item.ratio);

  const frame = createFrame(svg, size, { ...styles, marginLeft: 0 }, {
    ...space, notes: [...space.notes, describeOutside(ratios.filter(axis.isOutside).length, "x")],
  });
  const { g, innerWidth, innerHeight } = frame;
  const x = axis.createScale([0, innerWidth]);
  // Two rows can have the same name, so the rows are placed by number.
  const y = d3.scaleBand<number>().domain(d3.range(pathways.length)).range([0, innerHeight]);
  const placed = pathways.map((item, i) => ({ ...item, y: y(i)! + y.bandwidth() / 2 })).filter(isShown);

  drawGrid(frame, y as unknown as d3.AxisScale<d3.NumberValue>, styles, config);
  drawXAxis(frame, d3.axisBottom(x), ratio, styles);
  drawNames(frame, y, pathway, names, styles);
  const marks = g.selectAll("circle.enrichment-dot")
    .data(placed)
    .join("circle")
    .attr("class", "enrichment-dot")
    .attr("cx", (item) => x(item.ratio))
    .attr("cy", (item) => item.y)
    .attr("r", dots.radius)
    .attr("fill", dots.color)
    .attr("stroke", "#4B5563")
    .attr("stroke-width", 0.75);
  connectMarks(marks, placed.map(({ row }) => row));
  drawDotLegends(frame, dots);
  renderAnnotations(g, annotations, { xScale: x, yScale: y, innerWidth, innerHeight });
  drawTitles(svg, frame, size.width, styles, config);
};

export function EnrichmentDotPlot(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
