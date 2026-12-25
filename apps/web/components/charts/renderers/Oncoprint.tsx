"use client";

import React from "react";
import * as d3 from "d3";
import { BODY_FONT } from "@/lib/charts/fonts";
import { orderNames } from "@/lib/charts/name-order";
import { chooseSamples, MOST_KINDS, readOncoprint, USUAL_GENES, type OncoCell, type OncoGene } from "@/lib/charts/oncoprint";
import { smallestText } from "@/lib/charts/print-scale";
import { pickColumn } from "@/lib/charts/values";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import { categoryRotation, createFrame, drawMessage, drawTitles, drawXAxis, groupColor, xAxisHeight, type Frame } from "../chart-frame";
import { drawLegend } from "../chart-legend";
import { textWidth } from "../chart-notes";
import { layoutFrame } from "../frame-layout";
import { connectMarks } from "../row-marks";
import { drawSideNames, fitSideNames, NAME_GAP, NAME_LINE } from "../side-names";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

const NAME_SIZE = 11;
/** The part of the width that the names of the genes can use, and the space for the title of the axis. */
const NAME_ROOM = 0.35;
const TITLE_ROOM = 24;
/** A narrower column of a sample is hard to see in print. */
const NARROWEST_COLUMN = 2.4;
/** The names of the samples stand below the plot only when they do not cover each other. */
const NAMED_COLUMN = 9;

const UNCHANGED_COLOR = "#D1D5DB";
const LINE_COLOR = "#6B7280";

type Columns = Record<"sample" | "gene" | "change", string>;

/** Says what the cells without a change mean. An empty cell must never look like a sample without a change. */
function describeCells({ hasUnchanged, hasUnknown, hasGaps, samples }: ReturnType<typeof readOncoprint>): string[] {
  const kinds = [hasUnchanged && "Gray: no change found", hasUnknown && "Line: result not known", hasGaps && "White: not in the table"].filter(Boolean);
  const others = hasUnchanged ? "samples with a result" : `${samples.length} samples in the table${hasUnknown ? ", without unknown results" : ""}`;
  return [kinds.join(". "), `Numbers: samples with a change / ${others}`];
}

/** Chooses the genes and samples that have room. Fewer genes can bring a new note, so the layout is repeated until all rows are high enough. */
function planCells({ data, styles, journalPreset }: ChartProps, columns: Columns, size: { width: number; height: number }) {
  const smallest = smallestText(journalPreset);
  const nameSize = styles?.yTickFontSize || NAME_SIZE;
  const layOut = (most: number) => {
    const table = readOncoprint(data, columns, most);
    const kinds = orderNames(table.kinds, styles?.nameOrder?.change);
    const color = groupColor(styles);
    const legend = kinds.map((label, i) => ({ label, color: color(label, i) }));
    const names = fitSideNames(table.genes.map(({ name }) => name), { width: size.width * NAME_ROOM, rowHeight: size.height }, nameSize, smallest);
    const counts = table.genes.map(({ changed, total }) => `${changed}/${total}`);
    const needed = { left: names.width + NAME_GAP + TITLE_ROOM, right: textWidth(counts, NAME_SIZE) + 14, legend: styles?.groupColors ? [] : legend, isLegendAbove: true };
    const { innerWidth } = layoutFrame(size, { ...styles, marginLeft: 0 }, needed);
    const { samples, note } = chooseSamples(table, Math.floor(innerWidth / NARROWEST_COLUMN));
    const isNamed = innerWidth / samples.length >= NAMED_COLUMN;
    const rotation = categoryRotation(samples, innerWidth);
    const space = { ...needed, bottom: isNamed ? xAxisHeight(samples, styles?.xTickRotation || rotation, styles?.xTickFontSize ?? NAME_SIZE) : 40, notes: [...describeCells(table), ...table.notes, note] };
    const { innerHeight } = layoutFrame(size, { ...styles, marginLeft: 0 }, space);
    return { table, legend, counts, samples, isNamed, rotation, space, innerHeight, roomFor: Math.max(1, Math.floor(innerHeight / (smallest * NAME_LINE))) };
  };
  let plan = layOut(Math.max(1, Math.floor(styles?.maxGenes ?? USUAL_GENES)));
  while (plan.table.genes.length > plan.roomFor) plan = layOut(plan.roomFor);
  const rowHeight = plan.innerHeight / plan.table.genes.length;
  const names = fitSideNames(plan.table.genes.map(({ name }) => name), { width: size.width * NAME_ROOM, rowHeight }, nameSize, smallest);
  return { ...plan, names };
}

interface Scales {
  x: d3.ScaleBand<string>;
  y: d3.ScaleBand<number>;
}

type PlacedCell = OncoCell & { x: number; y: number };

/** Draws what the table says about each sample. Several changes of one cell stand below each other, so none is hidden. */
function drawCells({ g }: Frame, genes: OncoGene[], { x, y }: Scales, legend: { label: string; color: string }[]) {
  const cells = genes.flatMap(({ cells: entries }, i): PlacedCell[] =>
    x.domain().flatMap((sample) => (entries.has(sample) ? [{ ...entries.get(sample)!, x: x(sample)!, y: y(i)! }] : [])));
  const [width, height] = [x.bandwidth(), y.bandwidth()];
  const unchanged = cells.filter(({ changes, state }) => changes.size === 0 && state === "unchanged");
  const unknown = cells.filter(({ changes, state }) => changes.size === 0 && state === "unknown");
  const changes = cells.flatMap((cell) => {
    const kinds = legend.filter(({ label }) => cell.changes.has(label));
    return kinds.map(({ label, color }, i) => ({ row: cell.changes.get(label)!, color, x: cell.x, y: cell.y + (i * height) / kinds.length, height: height / kinds.length }));
  });

  connectMarks(g.selectAll(".unchanged").data(unchanged).join("rect").attr("class", "unchanged")
    .attr("x", (cell) => cell.x).attr("y", (cell) => cell.y).attr("width", width).attr("height", height).attr("fill", UNCHANGED_COLOR), unchanged.map(({ row }) => row!));
  connectMarks(g.selectAll(".unknown").data(unknown).join("line").attr("class", "unknown")
    .attr("x1", (cell) => cell.x).attr("x2", (cell) => cell.x + width).attr("y1", (cell) => cell.y + height / 2).attr("y2", (cell) => cell.y + height / 2)
    .attr("stroke", LINE_COLOR), unknown.map(({ row }) => row!));
  connectMarks(g.selectAll(".alteration").data(changes).join("rect").attr("class", "alteration")
    .attr("x", (change) => change.x).attr("y", (change) => change.y).attr("width", width).attr("height", (change) => change.height)
    .attr("fill", (change) => change.color), changes.map(({ row }) => row));
}

/** A frame around each gene, so that white cells still belong to a row, and the numbers of its samples. */
function drawRows({ g, innerWidth }: Frame, y: Scales["y"], counts: string[], fontSize: number) {
  g.selectAll(".gene-row").data(counts).join("rect").attr("class", "gene-row")
    .attr("x", -0.5).attr("width", innerWidth + 1).attr("y", (_, i) => y(i)!).attr("height", y.bandwidth())
    .attr("fill", "none").attr("stroke", "#D1D5DB").attr("stroke-width", 0.5);
  g.selectAll(".gene-count").data(counts).join("text").attr("class", "gene-count")
    .attr("x", innerWidth + 8).attr("y", (_, i) => y(i)! + y.bandwidth() / 2 + fontSize * 0.35)
    .attr("font-family", BODY_FONT).attr("font-size", fontSize).attr("fill", "#374151").text((count) => count);
}

const draw: DrawChart = (svg, props, size) => {
  const { data, config, styles, annotations } = props;
  const [sample, gene, change] = ["sample", "gene", "change"].map((slot) => pickColumn(data, config?.mappings?.[slot], [slot]));
  if (!sample || !gene || !change) return drawMessage(svg, size, "Choose the columns for the sample, the gene and the kind of change.");

  const { table, legend, counts, samples, isNamed, rotation, space, names } = planCells(props, { sample, gene, change }, size);
  if (legend.length === 0) return drawMessage(svg, size, `No row has a sample, a gene and a change in "${change}".`);
  if (legend.length > MOST_KINDS) return drawMessage(svg, size, `Choose another column for the kind of change: "${change}" has ${legend.length} different entries.`);

  const frame = createFrame(svg, size, { ...styles, marginLeft: 0 }, space);
  const { g, innerWidth, innerHeight } = frame;
  const x = d3.scaleBand().domain(samples).range([0, innerWidth]).paddingInner(0.15);
  const y = d3.scaleBand<number>().domain(d3.range(table.genes.length)).range([0, innerHeight]).paddingInner(0.2);

  drawRows(frame, y, counts, names.fontSize);
  drawCells(frame, table.genes, { x, y }, legend);
  drawXAxis(frame, d3.axisBottom(x).tickSize(0).tickValues(isNamed ? samples : []), isNamed ? sample : `${sample} (${samples.length < table.samples.length ? `${samples.length} of ` : ""}${table.samples.length})`, styles, rotation);
  drawSideNames(frame, y, gene, names, styles);
  g.selectAll(".domain").remove();
  drawLegend(frame, styles);
  renderAnnotations(g, annotations, { xScale: x, yScale: y, innerWidth, innerHeight });
  drawTitles(svg, frame, size.width, styles, config);
};

export function Oncoprint(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
