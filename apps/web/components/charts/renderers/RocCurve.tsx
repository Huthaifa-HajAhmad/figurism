"use client";

import React from "react";
import * as d3 from "d3";
import { BODY_FONT } from "@/lib/charts/fonts";
import type { RocPoint } from "@/lib/charts/roc";
import { orderNames } from "@/lib/charts/name-order";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import { createFrame, drawGrid, drawMessage, drawTitles, drawXAxis, drawYAxis, groupColor } from "../chart-frame";
import { drawLegend } from "../chart-legend";
import { textWidth } from "../chart-notes";
import { labelCurve, readRocData } from "../roc-curves";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

const LABEL_SIZE = 12;
const LABEL_EDGE = 8;

const draw: DrawChart = (svg, { data, config, styles, annotations }, size) => {
  const roc = readRocData(data, config?.mappings, styles?.lowerScoreIsEvent);
  if (typeof roc === "string") {
    drawMessage(svg, size, roc);
    return;
  }
  const colorOf = groupColor(styles);
  const curves = orderNames(roc.curves, styles?.nameOrder?.group, ({ name }) => name)
    .map((curve, i) => ({ points: curve.points, color: colorOf(curve.name, i), label: labelCurve(curve) }));
  // The names stand in the free corner of the plot. Names that are too long for it become a legend.
  const plotWidth = size.width - (styles?.marginLeft ?? 65) - (styles?.marginRight ?? 30);
  const hasLegend = textWidth(curves.map(({ label }) => label), LABEL_SIZE) > plotWidth - 2 * LABEL_EDGE;

  const frame = createFrame(svg, size, styles, {
    legend: hasLegend ? curves : [],
    notes: roc.notes,
  });
  const { g, innerWidth, innerHeight } = frame;
  const x = d3.scaleLinear().domain([0, 1]).range([0, innerWidth]);
  const y = d3.scaleLinear().domain([0, 1]).range([innerHeight, 0]);

  drawGrid(frame, y, styles, config);
  drawXAxis(frame, d3.axisBottom(x), "False positive rate (1 - specificity)", styles);
  drawYAxis(frame, d3.axisLeft(y), "True positive rate (sensitivity)", styles);

  // The diagonal shows a test that is no better than a coin toss.
  g.append("line")
    .attr("class", "chance-line")
    .attr("x1", x(0)).attr("y1", y(0)).attr("x2", x(1)).attr("y2", y(1))
    .attr("stroke", "#9CA3AF")
    .attr("stroke-dasharray", "4,4");

  curves.forEach(({ points, color, label }, i) => {
    g.append("path")
      .attr("class", "roc-curve")
      .attr("fill", "none")
      .attr("stroke", color)
      .attr("stroke-width", styles?.lineWidth || 2.5)
      .attr("d", d3.line<RocPoint>().x((p) => x(p.fpr)).y((p) => y(p.tpr))(points));
    if (hasLegend) return;
    g.append("text")
      .attr("x", innerWidth - LABEL_EDGE)
      .attr("y", innerHeight - 12 - (curves.length - 1 - i) * 16)
      .attr("text-anchor", "end")
      .attr("font-family", styles?.fontFamily || BODY_FONT)
      .attr("font-size", LABEL_SIZE)
      .attr("font-weight", "600")
      .attr("fill", color)
      .text(label);
  });
  drawLegend(frame, styles);

  renderAnnotations(g, annotations, { xScale: x, yScale: y, innerWidth, innerHeight });
  drawTitles(svg, frame, size.width, styles, config);
};

export function RocCurve(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
