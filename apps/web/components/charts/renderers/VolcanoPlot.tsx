"use client";

import React from "react";
import * as d3 from "d3";
import { BODY_FONT } from "@/lib/charts/fonts";
import { negativeLog10 } from "@/lib/charts/values";
import { describeOutside, planAxis, type ValueAxis, type ValueScale } from "@/lib/charts/value-axis";
import { findVolcanoColumns, readGenes, type Gene } from "@/lib/charts/volcano";
import type { EditorStyles } from "@/lib/figures/types";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import { createFrame, drawGrid, drawLimit, drawMessage, drawTitles, drawXAxis, drawYAxis, QUIET_COLOR, type Frame } from "../chart-frame";
import { textWidth } from "../chart-notes";
import { connectLimit, connectName } from "../movable-parts";
import { findMovedPlace, lineEnd } from "../moved-names";
import { connectMarks } from "../row-marks";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

const LABELLED_GENES = 5;
const LABEL_SIZE = 11;
const LABEL_GAP = 4;

/** Where a label can stand next to its point: 1 is right or below, -1 is left or above. */
const LABEL_SIDES = [[1, -1], [-1, -1], [1, 1], [-1, 1]] as const;

/** The first side where the label is inside the figure and does not cover a label that is already there. */
function placeLabel(gene: Gene, [cx, cy]: [number, number], right: number, placed: { left: number; y: number; width: number }[]) {
  const width = textWidth([gene.label], LABEL_SIZE);
  const places = LABEL_SIDES.map(([sideX, sideY]) => ({
    sideX,
    sideY,
    left: sideX > 0 ? cx + 14 : cx - 14 - width,
    y: sideY < 0 ? cy - 14 : cy + 22,
    width,
  }));
  const inside = places.filter((place) => place.left >= 0 && place.left + width <= right);
  const isFree = (place: (typeof places)[number]) =>
    placed.every((other) => Math.abs(other.y - place.y) >= LABEL_SIZE || other.left >= place.left + width + LABEL_GAP || other.left + other.width + LABEL_GAP <= place.left);
  return inside.find(isFree) ?? inside[0] ?? places[0]!;
}

/** Names the most significant genes. The user's own labels replace these. */
function labelTopGenes(frame: Frame, genes: Gene[], x: ValueScale, y: ValueScale, styles?: EditorStyles) {
  const { g, innerWidth, margin } = frame;
  const top = genes.filter((gene) => gene.label).sort((a, b) => b.y - a.y).slice(0, LABELLED_GENES);
  const placed: ReturnType<typeof placeLabel>[] = [];
  for (const gene of top) {
    const [cx, cy] = [x(gene.x), y(gene.y)];
    const place = placeLabel(gene, [cx, cy], innerWidth + margin.right - 6, placed);
    // The automatic places stay the same when the user moves one name, so the other names do not jump.
    placed.push(place);
    const moved = findMovedPlace(styles, gene.label, [cx, cy], frame);
    const [endX, endY] = moved ? lineEnd(moved, gene.label, LABEL_SIZE) : [12 * place.sideX, 12 * place.sideY];
    g.append("line").attr("x1", cx).attr("x2", cx + endX).attr("y1", cy).attr("y2", cy + endY).attr("stroke", "#6B6860");
    const name = g.append("text")
      .attr("x", cx + (moved ? moved[0] : 14 * place.sideX))
      .attr("y", moved ? cy + moved[1] : place.y)
      .attr("text-anchor", moved ? "middle" : place.sideX > 0 ? "start" : "end")
      .attr("font-family", styles?.fontFamily || BODY_FONT)
      .attr("font-size", LABEL_SIZE)
      .attr("font-weight", "500")
      .attr("fill", "#1A1918")
      .text(gene.label);
    connectName(name, { owner: { name: gene.label }, point: [cx, cy] });
  }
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

  const { genes, rows, yTitle, notes, problem } = readGenes(data, { x: xKey, y: yKey, label: labelKey }, styles?.foldChangeKind);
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
    notes: [...notes, describeOutside(changes.filter(xAxis.isOutside).length, "x"), describeOutside(heights.filter(yAxis.isOutside).length, "y")],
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
