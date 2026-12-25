"use client";

import React from "react";
import * as d3 from "d3";
import { BODY_FONT } from "@/lib/charts/fonts";
import { describeLimits, describeUnusableRows } from "@/lib/charts/left-out";
import { readMeasurement } from "@/lib/charts/limits";
import { entryOf } from "@/lib/charts/name-order";
import { describeProtein, type Domain } from "@/lib/charts/protein";
import { pickColumn, readLabel, readNumber } from "@/lib/charts/values";
import type { EditorStyles } from "@/lib/figures/types";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import { createFrame, drawGrid, drawMessage, drawTitles, drawUserLimits, drawXAxis, drawYAxis, type Frame } from "../chart-frame";
import { drawLegend } from "../chart-legend";
import { NAME_SIZE, placeNames, type Head } from "../lollipop-labels";
import { connectName } from "../movable-parts";
import { findMovedPlace, lineEnd } from "../moved-names";
import { connectMarks } from "../row-marks";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

interface Variant {
  pos: number;
  count: number;
  name: string;
  type: string;
}

const TYPE_COLORS: Record<string, string> = {
  missense: "#0D7377",
  nonsense: "#EF4444",
  "stop-gain": "#EF4444",
  "stop-gained": "#EF4444",
  frameshift: "#8B5CF6",
  "in-frame": "#F59E0B",
  indel: "#F59E0B",
  splice: "#EC4899",
  synonymous: "#9CA3AF",
};
const OTHER_TYPE_COLOR = "#4B5563";
const DOMAIN_COLORS = ["#FED7AA", "#BFDBFE", "#BBF7D0", "#DDD6FE", "#FBCFE8", "#FDE68A"];
const PROTEIN_HEIGHT = 16;

/** "Missense" and "missense_variant" (the name that the tool Ensembl VEP uses) mean the same. */
const normalizeType = (type: string) => type.toLowerCase().replace(/_variant$/, "").replace(/[_ ]/g, "-");

/** Draws the protein as a bar, with its domains on top. */
function drawProtein({ g, innerWidth }: Frame, domains: Domain[], x: d3.ScaleLinear<number, number>, middle: number) {
  g.append("rect")
    .attr("class", "protein")
    .attr("y", middle - PROTEIN_HEIGHT / 2)
    .attr("width", innerWidth)
    .attr("height", PROTEIN_HEIGHT)
    .attr("rx", 4)
    .attr("fill", "#E5E7EB")
    .attr("stroke", "#9CA3AF");

  domains.forEach(({ name, start, end }, i) => {
    // A domain around a single mutation still needs a width that can be seen.
    const width = Math.max(x(end) - x(start), 3);
    const domain = g.append("g").attr("class", "protein-domain");
    const color = DOMAIN_COLORS[i % DOMAIN_COLORS.length];
    domain.append("rect")
      .attr("x", x(start))
      .attr("y", middle - PROTEIN_HEIGHT / 2 - 2)
      .attr("width", width)
      .attr("height", PROTEIN_HEIGHT + 4)
      .attr("rx", 5)
      .attr("fill", color)
      .attr("stroke", d3.color(color)!.darker(0.8).toString());
    domain.append("text")
      .attr("x", x(start) + width / 2)
      .attr("y", middle + 3.5)
      .attr("text-anchor", "middle")
      .attr("font-family", BODY_FONT)
      .attr("font-size", 10)
      .attr("font-weight", "600")
      .attr("fill", "#1F2937")
      .text(name);
  });
}

type VariantHead = Variant & Head;

function drawHeads({ g }: Frame, heads: VariantHead[], colorOf: (type: string) => string, lineWidth: number) {
  for (const { x, y, r, bottom, type } of heads) {
    g.append("line")
      .attr("x1", x).attr("x2", x)
      .attr("y1", bottom).attr("y2", y)
      .attr("stroke", "#6B7280")
      .attr("stroke-width", lineWidth);
    g.append("circle")
      .attr("class", "lollipop-head")
      .attr("cx", x)
      .attr("cy", y)
      .attr("r", r)
      .attr("fill", colorOf(type))
      .attr("stroke", "#FFFFFF")
      .attr("stroke-width", 1.5);
  }
}

const drawNameLine = (g: Frame["g"], [x1, y1]: [number, number], [x2, y2]: [number, number]) =>
  g.append("line").attr("class", "name-line").attr("x1", x1).attr("y1", y1).attr("x2", x2).attr("y2", y2).attr("stroke", "#9CA3AF").attr("stroke-width", 0.75);

/**
 * Writes each name at its free place, or where the user moved it. A thin line then leads back to the head.
 * The free places stay the same when the user moves one name, so the other names do not jump.
 */
function drawNames(frame: Frame, named: VariantHead[], heads: VariantHead[], styles?: EditorStyles) {
  const { g, innerWidth } = frame;
  const free = new Map(placeNames(named, heads, { left: 0, right: innerWidth + 8, top: -8 }).map((place) => [place.head, place]));
  for (const head of named) {
    const moved = findMovedPlace(styles, head.name, [head.x, head.y], frame);
    const place = moved ? { x: head.x + moved[0], y: head.y + moved[1], anchor: "middle" } : free.get(head);
    if (!place) continue;
    const { line } = free.get(head) ?? {};
    if (moved) {
      const [endX, endY] = lineEnd(moved, head.name, NAME_SIZE);
      drawNameLine(g, [head.x, head.y], [head.x + endX, head.y + endY]);
    } else if (line) drawNameLine(g, [head.x, line[0]], [head.x, line[1]]);
    const text = g.append("text")
      .attr("class", "mutation-name")
      .attr("x", place.x)
      .attr("y", place.y)
      .attr("text-anchor", place.anchor)
      .attr("font-family", BODY_FONT)
      .attr("font-size", NAME_SIZE)
      .attr("font-weight", "bold")
      .attr("fill", "#111827")
      .text(head.name);
    connectName(text, { owner: { name: head.name }, point: [head.x, head.y] });
  }
}

const draw: DrawChart = (svg, { data, config, styles, annotations }, size) => {
  const mappings = config?.mappings;
  const posKey = pickColumn(data, mappings?.pos, ["pos", "position", "aa_pos"]);
  const countKey = pickColumn(data, mappings?.count, ["count", "recurrence", "freq"]);
  const nameKey = pickColumn(data, mappings?.hgvsp, ["hgvsp", "protein_change", "variant"]);
  const typeKey = pickColumn(data, mappings?.mutation_type, ["mutation_type", "type"]);
  if (!posKey || !countKey) return drawMessage(svg, size, "Choose the columns for position and count.");

  // A position below 0 lies outside of the protein.
  const rows = data.filter((row) => (readNumber(row[posKey]) ?? -1) >= 0 && (readMeasurement(row[countKey])?.value ?? -1) >= 0);
  const variants = rows.map((row): Variant => {
    const text = (key?: string) => (key && readLabel(row[key])) || "";
    return {
      pos: readNumber(row[posKey])!, count: readMeasurement(row[countKey])!.value,
      name: text(nameKey), type: text(typeKey),
    };
  });
  if (variants.length === 0) return drawMessage(svg, size, "Choose columns with numbers for position and count.");

  const protein = describeProtein(rows, {
    pos: posKey,
    domain: pickColumn(data, mappings?.domain, ["domain"]),
    length: pickColumn(data, mappings?.protein_length, ["protein_length", "aa_length"]),
    start: pickColumn(data, mappings?.domain_start, ["domain_start"]),
    end: pickColumn(data, mappings?.domain_end, ["domain_end"]),
  }, styles);
  const colorOf = (type: string) => entryOf(TYPE_COLORS, normalizeType(type)) ?? OTHER_TYPE_COLOR;
  const types = [...new Set(variants.map((v) => v.type))].filter((type) => type);
  const frame = createFrame(svg, size, styles, {
    legend: types.map((type) => ({ label: type, color: colorOf(type) })),
    notes: [
      describeUnusableRows(data.length - rows.length, [posKey, countKey]), describeLimits(rows, [countKey], "drawn"), ...protein.notes,
    ],
  });
  const { g, innerWidth, innerHeight } = frame;

  // Without any count above 0, the axis still needs a length.
  const maxCount = d3.max(variants, (v) => v.count) || 1;
  const proteinMiddle = innerHeight - PROTEIN_HEIGHT;
  const x = d3.scaleLinear().domain([1, protein.end]).range([0, innerWidth]);
  const limit = (styles?.showThresholds && styles.thresholdY) || 0;
  const y = d3.scaleLinear().domain([0, Math.max(maxCount * 1.2, limit * 1.05)]).range([proteinMiddle - PROTEIN_HEIGHT / 2, 0]);
  // The size of a head shows the count. The setting makes all heads larger or smaller together.
  const headSize = styles?.pointRadius || 4;
  const radius = d3.scaleSqrt().domain([0, maxCount]).range([headSize * 0.75, headSize * 2.375]);

  drawGrid(frame, y, styles, config);
  drawXAxis(frame, d3.axisBottom(x), "Amino acid position", styles);
  drawYAxis(frame, d3.axisLeft(y).ticks(5), countKey, styles);
  drawProtein(frame, protein.domains, x, proteinMiddle);

  const heads = variants.map((variant) => ({ ...variant, x: x(variant.pos), y: y(variant.count), r: radius(variant.count), bottom: y(0) }));
  drawHeads(frame, heads, colorOf, styles?.lineWidth || 2);
  connectMarks(g.selectAll<SVGCircleElement, unknown>(".lollipop-head"), rows);
  // Only the frequent mutations get a name. All names together would overlap.
  drawNames(frame, heads.filter(({ name, count }) => name && count >= maxCount * 0.45), heads, styles);

  drawUserLimits(frame, styles, { y });
  drawLegend(frame, styles);
  renderAnnotations(g, annotations, {
    xScale: x, yScale: y, innerWidth, innerHeight, data: variants, xKey: "pos", yKey: "count", labelKey: "name",
  });
  drawTitles(svg, frame, size.width, styles, config);
};

export function MutationLollipop(props: ChartProps) {
  const svgRef = useChart(props, draw, { width: 720, height: 420 });
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
