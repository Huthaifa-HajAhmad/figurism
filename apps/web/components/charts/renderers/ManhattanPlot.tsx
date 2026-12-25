"use client";

import React from "react";
import * as d3 from "d3";
import { describeLimits, describeUnusableRows, describeZeroPValues } from "@/lib/charts/left-out";
import { readMeasurement } from "@/lib/charts/limits";
import { describeOutside, planAxis } from "@/lib/charts/value-axis";
import { compareChromosomes, holdsLogarithms, negativeLog10, pickColumn, readLabel, readNumber, type Row } from "@/lib/charts/values";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import { createFrame, drawGrid, drawLimit, drawMessage, drawTitles, drawXAxis, drawYAxis } from "../chart-frame";
import { connectMarks } from "../row-marks";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

interface Variant {
  chromosome: string;
  position: number;
  /** -log10 of the p-value. */
  y: number;
  label: string;
}

/** The usual limits in genome-wide studies: "suggestive" and "genome-wide significant". */
const SUGGESTIVE = negativeLog10(1e-5);
const SIGNIFICANT = negativeLog10(5e-8);

/** Lays the chromosomes next to each other and returns where each one starts and has its middle. */
function layOutGenome(variants: Variant[]) {
  const lengths = d3.rollup(variants, (list) => d3.max(list, (v) => v.position) ?? 0, (v) => v.chromosome);
  const names = [...lengths.keys()].sort(compareChromosomes);
  const gap = d3.sum(lengths.values()) * 0.01;

  let start = 0;
  const chromosomes = names.map((name) => {
    const length = Math.max(lengths.get(name) ?? 0, 1);
    const chromosome = { name, start, middle: start + length / 2 };
    start += length + gap;
    return chromosome;
  });
  return { chromosomes, total: start };
}

/** Says why a column cannot be drawn as significance. null means that it can. */
function findProblem(data: Row[], column: string): string | null {
  const values = data.flatMap((row) => readMeasurement(row[column])?.value ?? []);
  if (values.length === 0) return `Choose another p-value column: "${column}" has no numbers.`;
  if (values.some((value) => value < 0)) return `Choose another p-value column: "${column}" has negative values.`;
  const isTooLarge = !holdsLogarithms(column) && values.some((value) => value > 1);
  return isTooLarge ? `"${column}" has values above 1, so these are not p-values. Choose another column.` : null;
}

const draw: DrawChart = (svg, { data, config, styles, annotations }, size) => {
  const mappings = config?.mappings;
  const chromosomeKey = pickColumn(data, mappings?.chromosome, ["chromosome", "chr", "CHR"]);
  const positionKey = pickColumn(data, mappings?.position, ["position", "pos", "bp", "BP"]);
  const pKey = pickColumn(data, mappings?.pvalue, ["pvalue", "p_value", "P"]);
  const labelKey = pickColumn(data, mappings?.rsid, ["rsid"]);
  if (!chromosomeKey || !positionKey || !pKey) {
    drawMessage(svg, size, "Choose the columns for chromosome, position and p-value.");
    return;
  }

  const problem = findProblem(data, pKey);
  if (problem) {
    drawMessage(svg, size, problem);
    return;
  }
  const isLogarithm = holdsLogarithms(pKey);

  const readChromosome = (row: Row) => readLabel(row[chromosomeKey])?.replace(/^chr/i, "");
  // A position below 0 would lie in the chromosome before.
  const rows = data.filter((row) => readChromosome(row) && (readNumber(row[positionKey]) ?? -1) >= 0 && readMeasurement(row[pKey]));
  const variants = rows.map((row): Variant => {
    const { value } = readMeasurement(row[pKey])!;
    return {
      chromosome: readChromosome(row)!,
      position: readNumber(row[positionKey])!,
      y: isLogarithm ? value : negativeLog10(value),
      label: (labelKey && readLabel(row[labelKey])) || "",
    };
  });
  if (variants.length === 0) {
    drawMessage(svg, size, "No row has a chromosome, a position and a p-value.");
    return;
  }

  const { chromosomes, total } = layOutGenome(variants);
  const startOf = new Map(chromosomes.map(({ name, start }) => [name, start]));
  const indexOf = new Map(chromosomes.map(({ name }, index) => [name, index]));
  const points = variants.map((variant) => ({ ...variant, x: startOf.get(variant.chromosome)! + variant.position }));

  const usedLimits: number[] = styles?.thresholdY !== undefined ? [styles.thresholdY] : [SUGGESTIVE, SIGNIFICANT];
  const limits = styles?.showThresholds === false ? [] : usedLimits;
  const highest = Math.max(d3.max(points, (point) => point.y) ?? 0, ...limits);
  const heights = points.map((point) => point.y);
  // The y axis already shows logarithms, so only its limits can be set.
  const yAxis = planAxis("y", { ...styles, yScale: undefined }, { column: pKey, values: heights, domain: [0, highest * 1.05] });
  if (yAxis.problem) return drawMessage(svg, size, yAxis.problem);
  const shown = points.filter((point) => !yAxis.isOutside(point.y));

  const frame = createFrame(svg, size, styles, {
    notes: [
      describeUnusableRows(data.length - rows.length, [chromosomeKey, positionKey, pKey]),
      describeLimits(rows, [pKey], "drawn"),
      isLogarithm ? "" : describeZeroPValues(rows.filter((_, i) => !yAxis.isOutside(heights[i])), pKey),
      describeOutside(heights.filter(yAxis.isOutside).length, "y"),
    ],
  });
  const { g, innerWidth, innerHeight } = frame;
  const x = d3.scaleLinear().domain([0, total]).range([0, innerWidth]);
  const y = yAxis.createScale([innerHeight, 0]);

  // Labels that would overlap are left out: small chromosomes are narrower than their number.
  let lastLabelEnd = -Infinity;
  const labelled = chromosomes.filter(({ name, middle }) => {
    const halfWidth = name.length * 4 + 1;
    if (x(middle) - halfWidth < lastLabelEnd) return false;
    lastLabelEnd = x(middle) + halfWidth;
    return true;
  });

  drawGrid(frame, y, styles, config);
  drawXAxis(
    frame,
    d3.axisBottom(x).tickValues(labelled.map(({ middle }) => middle)).tickFormat((_, i) => labelled[i].name),
    "Chromosome",
    styles
  );
  drawYAxis(frame, d3.axisLeft(y), isLogarithm ? pKey : `-log10(${pKey})`, styles);

  const colors = [styles?.colors?.[0] || "#0D7377", styles?.colors?.[1] || "#3D405B"];
  const marks = g.selectAll("circle")
    .data(shown)
    .join("circle")
    .attr("cx", (point) => x(point.x))
    .attr("cy", (point) => y(point.y))
    .attr("r", styles?.pointRadius || 3)
    .attr("opacity", styles?.pointOpacity ?? 0.85)
    .attr("fill", (point) => colors[indexOf.get(point.chromosome)! % 2]);
  connectMarks(marks, rows.filter((_, i) => !yAxis.isOutside(points[i].y)));

  limits.filter((limit) => !yAxis.isOutside(limit)).forEach((limit) =>
    drawLimit(g, [0, y(limit)], [innerWidth, y(limit)], styles?.thresholdColor || (limit === SUGGESTIVE ? "#9CA3AF" : "#E07A5F"))
  );
  renderAnnotations(g, annotations, {
    xScale: x, yScale: y, innerWidth, innerHeight, data: shown, xKey: "x", yKey: "y", labelKey: "label",
  });
  drawTitles(svg, frame, size.width, styles, config);
};

export function ManhattanPlot(props: ChartProps) {
  const svgRef = useChart(props, draw, { width: 720, height: 420 });
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
