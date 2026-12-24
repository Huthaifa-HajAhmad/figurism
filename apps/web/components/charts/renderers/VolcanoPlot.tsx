"use client";

import React from "react";
import * as d3 from "d3";
import { BODY_FONT } from "@/lib/charts/fonts";
import { negativeLog10, pickColumn } from "@/lib/charts/values";
import { readGenes, type Gene } from "@/lib/charts/volcano";
import type { EditorStyles } from "@/lib/figures/types";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import { createFrame, drawGrid, drawLimit, drawMessage, drawTitles, drawXAxis, drawYAxis, QUIET_COLOR, type Frame } from "../chart-frame";
import { textWidth } from "../chart-notes";
import { connectLimit, connectName } from "../movable-parts";
import { connectMarks } from "../row-marks";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

const LABELLED_GENES = 5;
const LABEL_SIZE = 11;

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
    placed.every((other) => Math.abs(other.y - place.y) >= LABEL_SIZE || other.left >= place.left + width || other.left + other.width <= place.left);
  return inside.find(isFree) ?? inside[0] ?? places[0]!;
}

/** The place that the user chose. A smaller panel can have no space there, and then the chart chooses the place. */
function findMovedPlace(offset: [number, number] | undefined, [cx, cy]: [number, number], { innerWidth, innerHeight, margin }: Frame) {
  if (!offset) return undefined;
  const [x, y] = [cx + offset[0], cy + offset[1]];
  const isOnPaper = x > -margin.left && x < innerWidth + margin.right && y > -margin.top && y < innerHeight + margin.bottom;
  return isOnPaper ? offset : undefined;
}

/** The nearest end of a name, for the thin line from the point. "middle" is the middle of the name on its base line. */
function lineEnd([x, y]: [number, number], width: number): [number, number] {
  const half = width / 2 + 2;
  return [Math.max(x - half, Math.min(0, x + half)), y < 0 ? y + 2 : Math.max(0, y - LABEL_SIZE + 1)];
}

/** Names the most significant genes. The user's own labels replace these. */
function labelTopGenes(frame: Frame, genes: Gene[], x: d3.ScaleLinear<number, number>, y: d3.ScaleLinear<number, number>, styles?: EditorStyles) {
  const { g, innerWidth, margin } = frame;
  const top = genes.filter((gene) => gene.label).sort((a, b) => b.y - a.y).slice(0, LABELLED_GENES);
  const placed: ReturnType<typeof placeLabel>[] = [];
  for (const gene of top) {
    const [cx, cy] = [x(gene.x), y(gene.y)];
    const place = placeLabel(gene, [cx, cy], innerWidth + margin.right - 6, placed);
    // The automatic places stay the same when the user moves one name, so the other names do not jump.
    placed.push(place);
    const moved = findMovedPlace(styles?.nameOffsets?.[gene.label], [cx, cy], frame);
    const [endX, endY] = moved ? lineEnd(moved, textWidth([gene.label], LABEL_SIZE)) : [12 * place.sideX, 12 * place.sideY];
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

const draw: DrawChart = (svg, { data, config, styles, annotations }, size) => {
  const mappings = config?.mappings;
  const xKey = pickColumn(data, mappings?.x, ["x", "log2FoldChange", "log2fc", "log2_fold_change"]);
  const yKey = pickColumn(data, mappings?.y, ["y", "padj", "pvalue", "pval", "p_value"]);
  const labelKey = pickColumn(data, mappings?.label, ["label", "gene_symbol", "gene_name", "gene", "symbol"]);
  if (!xKey || !yKey) return drawMessage(svg, size, "Choose the columns for fold change and p-value.");

  const { genes, rows, yTitle, notes, problem } = readGenes(data, { x: xKey, y: yKey, label: labelKey }, styles?.foldChangeKind);
  if (problem !== undefined) return drawMessage(svg, size, problem);

  const minChange = Math.abs(styles?.thresholdX ?? 1);
  const minSignificance = styles?.thresholdY ?? negativeLog10(0.05);
  const frame = createFrame(svg, size, styles, { notes });
  const { g, innerWidth, innerHeight } = frame;
  const widest = Math.max(2, minChange * 1.1, d3.max(genes, (gene) => Math.abs(gene.x))!);
  const highest = Math.max(minSignificance, d3.max(genes, (gene) => gene.y)!) * 1.05;
  const x = d3.scaleLinear().domain([-widest, widest]).nice().range([0, innerWidth]);
  const y = d3.scaleLinear().domain([0, highest]).nice().range([innerHeight, 0]);

  drawGrid(frame, y, styles, config);
  drawXAxis(frame, d3.axisBottom(x), "log2(Fold Change)", styles);
  drawYAxis(frame, d3.axisLeft(y), yTitle, styles);
  if (styles?.showThresholds !== false) {
    const limitColor = styles?.thresholdColor || "#9C9890";
    connectLimit(drawLimit(g, [0, y(minSignificance)], [innerWidth, y(minSignificance)], limitColor), {
      setting: "thresholdY", valueAt: (point) => y.invert(point.y),
    });
    for (const change of [-minChange, minChange]) {
      connectLimit(drawLimit(g, [x(change), 0], [x(change), innerHeight], limitColor), {
        // Both lines show the same limit, one for lower and one for higher expression.
        setting: "thresholdX", valueAt: (point) => Math.abs(x.invert(point.x)),
      });
    }
  }

  const passes = (gene: Gene) => !gene.mayBeWeaker && gene.y >= minSignificance && Math.abs(gene.x) >= minChange;
  const [downColor, upColor] = [styles?.colors?.[0] || "#0D7377", styles?.colors?.[1] || "#E07A5F"];
  const points = g.selectAll("circle")
    .data(genes)
    .join("circle")
    .attr("cx", (gene) => x(gene.x))
    .attr("cy", (gene) => y(gene.y))
    .attr("r", styles?.pointRadius ?? 4)
    .attr("opacity", styles?.pointOpacity ?? 0.85)
    .attr("fill", (gene) => (!passes(gene) ? QUIET_COLOR : gene.x > 0 ? upColor : downColor));
  connectMarks(points, rows);

  if (annotations?.length) {
    renderAnnotations(g, annotations, {
      xScale: x, yScale: y, innerWidth, innerHeight, data: genes, xKey: "x", yKey: "y", labelKey: "label",
    });
  } else {
    labelTopGenes(frame, genes.filter(passes), x, y, styles);
  }
  drawTitles(svg, frame, size.width, styles, config);
};

export function VolcanoPlot(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
