"use client";

import React from "react";
import * as d3 from "d3";
import { negativeLog10 } from "@/lib/charts/values";
import { describeZeroPValues } from "@/lib/charts/left-out";
import { describeOutside, planAxis, type ValueAxis, type ValueScale } from "@/lib/charts/value-axis";
import { findVolcanoColumns, readGenes, type Gene } from "@/lib/charts/volcano";
import type { EditorStyles } from "@/lib/figures/types";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import { createFrame, drawGrid, drawLimit, drawMessage, drawTitles, drawXAxis, drawYAxis, QUIET_COLOR, type Frame } from "../chart-frame";
import { connectLimit } from "../movable-parts";
import { drawPointNames } from "../point-names";
import { connectMarks } from "../row-marks";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

const LABELLED_GENES = 5;

/** Names the most significant genes. The user's own labels replace these. */
function labelTopGenes(frame: Frame, genes: Gene[], x: ValueScale, y: ValueScale, styles?: EditorStyles) {
  const top = genes.filter((gene) => gene.label).sort((a, b) => b.y - a.y).slice(0, LABELLED_GENES);
  drawPointNames(frame, top.map((gene) => ({ label: gene.label, x: x(gene.x), y: y(gene.y) })), styles);
}

/** The lines between genes that changed and genes that did not. The user can pull them. A line outside of the axes is not drawn. */
function drawCutOffs(
  { g, innerWidth, innerHeight }: Frame,
  limits: { change: number; significance: number },
  { x, y, xAxis, yAxis }: { x: ValueScale; y: ValueScale; xAxis: ValueAxis; yAxis: ValueAxis },
  color = "#9C9890"
) {
  const level = y(limits.significance);
  if (!yAxis.isOutside(limits.significance)) {
    connectLimit(drawLimit(g, [0, level], [innerWidth, level], color), { setting: "thresholdY", valueAt: (point) => y.invert(point.y) });
  }
  for (const change of [-limits.change, limits.change].filter((value) => !xAxis.isOutside(value))) {
    connectLimit(drawLimit(g, [x(change), 0], [x(change), innerHeight], color), {
      // Both lines show the same limit, one for lower and one for higher expression.
      setting: "thresholdX", valueAt: (point) => Math.abs(x.invert(point.x)),
    });
  }
}

const draw: DrawChart = (svg, { data, config, styles, annotations }, size) => {
  const { x: xKey, y: yKey, label: labelKey } = findVolcanoColumns(data, config?.mappings);
  if (!xKey || !yKey) return drawMessage(svg, size, "Choose the columns for fold change and p-value.");

  const { genes, rows, isPValue, yTitle, notes, problem } = readGenes(data, { x: xKey, y: yKey, label: labelKey }, styles?.foldChangeKind);
  if (problem !== undefined) return drawMessage(svg, size, problem);

  const minChange = Math.abs(styles?.thresholdX ?? 1);
  const minSignificance = styles?.thresholdY ?? negativeLog10(0.05);
  const widest = Math.max(2, minChange * 1.1, d3.max(genes, (gene) => Math.abs(gene.x))!);
  const highest = Math.max(minSignificance, d3.max(genes, (gene) => gene.y)!) * 1.05;
  const [changes, heights] = [genes.map((gene) => gene.x), genes.map((gene) => gene.y)];
  // Both axes already show logarithms, so only their limits can be set.
  const limits = { ...styles, xScale: undefined, yScale: undefined };
  const xAxis = planAxis("x", limits, { column: xKey, values: changes, domain: [-widest, widest] });
  const yAxis = planAxis("y", limits, { column: yKey, values: heights, domain: [0, highest] });
  const wrongLimits = xAxis.problem ?? yAxis.problem;
  if (wrongLimits) return drawMessage(svg, size, wrongLimits);
  const isShown = (gene: Gene) => !xAxis.isOutside(gene.x) && !yAxis.isOutside(gene.y);
  const shown = genes.filter(isShown);

  const frame = createFrame(svg, size, styles, {
    notes: [
      ...notes,
      isPValue ? describeZeroPValues(rows.filter((_, i) => isShown(genes[i])), yKey) : "",
      describeOutside(changes.filter(xAxis.isOutside).length, "x"),
      describeOutside(heights.filter(yAxis.isOutside).length, "y"),
    ],
  });
  const { g, innerWidth, innerHeight } = frame;
  const x = xAxis.createScale([0, innerWidth]);
  const y = yAxis.createScale([innerHeight, 0]);

  drawGrid(frame, y, styles, config);
  drawXAxis(frame, d3.axisBottom(x), "log2(Fold Change)", styles);
  drawYAxis(frame, d3.axisLeft(y), yTitle, styles);
  if (styles?.showThresholds !== false) drawCutOffs(frame, { change: minChange, significance: minSignificance }, { x, y, xAxis, yAxis }, styles?.thresholdColor);

  const passes = (gene: Gene) => !gene.mayBeWeaker && gene.y >= minSignificance && Math.abs(gene.x) >= minChange;
  const [downColor, upColor] = [styles?.colors?.[0] || "#0D7377", styles?.colors?.[1] || "#E07A5F"];
  const points = g.selectAll("circle")
    .data(shown)
    .join("circle")
    .attr("cx", (gene) => x(gene.x))
    .attr("cy", (gene) => y(gene.y))
    .attr("r", styles?.pointRadius ?? 4)
    .attr("opacity", styles?.pointOpacity ?? 0.85)
    .attr("fill", (gene) => (!passes(gene) ? QUIET_COLOR : gene.x > 0 ? upColor : downColor));
  connectMarks(points, rows.filter((_, i) => isShown(genes[i])));

  if (annotations?.length) {
    renderAnnotations(g, annotations, {
      xScale: x, yScale: y, innerWidth, innerHeight, data: shown, xKey: "x", yKey: "y", labelKey: "label",
    });
  } else {
    labelTopGenes(frame, shown.filter(passes), x, y, styles);
  }
  drawTitles(svg, frame, size.width, styles, config);
};

export function VolcanoPlot(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
