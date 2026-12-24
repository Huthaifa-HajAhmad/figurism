"use client";

import React from "react";
import * as d3 from "d3";
import { BODY_FONT } from "@/lib/charts/fonts";
import { pickColumn, readLabel, readNumber } from "@/lib/charts/values";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import { createFrame, drawMessage, drawTitles, drawXAxis, textWidth } from "../chart-frame";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

interface Study {
  name: string;
  effect: number;
  lower: number;
  upper: number;
}

/**
 * Ratios (odds, hazard, risk) are positive and belong on a logarithmic axis, where "no effect" is 1.
 * Differences (such as beta) can be negative. They use a linear axis, where "no effect" is 0.
 */
function createXScale(studies: Study[], width: number) {
  const isRatio = studies.every((study) => study.effect > 0 && study.lower > 0);
  const noEffect = isRatio ? 1 : 0;
  const lowest = Math.min(noEffect, d3.min(studies, (s) => s.lower)!);
  const highest = Math.max(noEffect, d3.max(studies, (s) => s.upper)!);
  const x = isRatio
    ? d3.scaleLog().domain([lowest / 1.2, highest * 1.2]).range([0, width])
    : d3.scaleLinear().domain([lowest, highest]).nice().range([0, width]);
  return { x, noEffect, isRatio };
}

/** Smaller text is not readable in print. */
const SMALLEST_FONT = 6;

/** The text on both sides leaves at least 30% of the width for the plot, so it gets smaller in a narrow figure. */
function sideText(names: string[], results: string[], width: number, wantedSize: number) {
  const room = width * 0.7 - 44;
  const fontSize = Math.max(SMALLEST_FONT, Math.min(wantedSize, room / (textWidth(names, 1) + textWidth(results, 1))));
  const right = textWidth(results, fontSize) + 24;
  // Names that are still too long are cut off, and not the results.
  return { fontSize, right, left: Math.min(textWidth(names, fontSize) + 20, width * 0.7 - right) };
}

const draw: DrawChart = (svg, { data, config, styles, annotations }, size) => {
  const mappings = config?.mappings;
  const studyKey = pickColumn(data, mappings?.study, ["study", "label"]);
  const effectKey = pickColumn(data, mappings?.effect, ["effect"]);
  const lowerKey = pickColumn(data, mappings?.ci_lower, ["ci_lower"]);
  const upperKey = pickColumn(data, mappings?.ci_upper, ["ci_upper"]);
  if (!studyKey || !effectKey || !lowerKey || !upperKey) {
    drawMessage(svg, size, "Choose the columns for study, effect, lower limit and upper limit.");
    return;
  }

  const studies = data.flatMap((row): Study[] => {
    const [effect, lower, upper] = [effectKey, lowerKey, upperKey].map((key) => readNumber(row[key]));
    if (effect === null || lower === null || upper === null) return [];
    return [{ name: readLabel(row[studyKey]) ?? "", effect, lower, upper }];
  });
  if (studies.length === 0) {
    drawMessage(svg, size, "Choose columns with numbers for the effect and its limits.");
    return;
  }

  const results = studies.map((s) => `${s.effect.toFixed(2)} (${s.lower.toFixed(2)}–${s.upper.toFixed(2)})`);
  const { fontSize, ...sides } = sideText(studies.map((study) => study.name), results, size.width, styles?.yTickFontSize || 11);
  const frame = createFrame(svg, size, styles, sides);
  const { g, innerWidth, innerHeight } = frame;
  const { x, noEffect, isRatio } = createXScale(studies, innerWidth);
  // Two rows can have the same study name, so the rows are placed by number.
  const y = d3.scaleBand<number>().domain(d3.range(studies.length)).range([0, innerHeight]).padding(0.5);
  const middle = (index: number) => y(index)! + y.bandwidth() / 2;

  drawXAxis(frame, d3.axisBottom(x).ticks(5, isRatio ? "~g" : undefined), effectKey, styles);
  g.append("line")
    .attr("class", "no-effect")
    .attr("x1", x(noEffect)).attr("x2", x(noEffect))
    .attr("y2", innerHeight)
    .attr("stroke", "#9CA3AF")
    .attr("stroke-dasharray", "4,4");

  const color = styles?.colors?.[0] || "#0D7377";
  const addText = (text: string, dx: number, index: number, anchor: string) =>
    g.append("text")
      .attr("x", dx)
      .attr("y", middle(index) + 4)
      .attr("text-anchor", anchor)
      .attr("font-family", styles?.fontFamily || BODY_FONT)
      .attr("font-size", fontSize)
      .attr("fill", styles?.yTickColor || "#374151")
      .text(text);

  studies.forEach((study, i) => {
    g.append("line")
      .attr("class", "interval")
      .attr("x1", x(study.lower)).attr("x2", x(study.upper))
      .attr("y1", middle(i)).attr("y2", middle(i))
      .attr("stroke", color)
      .attr("stroke-width", styles?.lineWidth || 2);
    g.append("rect")
      .attr("class", "effect")
      .attr("x", x(study.effect) - 4)
      .attr("y", middle(i) - 4)
      .attr("width", 8)
      .attr("height", 8)
      .attr("fill", color);
    addText(study.name, -12, i, "end");
    addText(results[i], innerWidth + 12, i, "start");
  });

  renderAnnotations(g, annotations, { xScale: x, yScale: y, innerWidth, innerHeight });
  drawTitles(svg, frame, size.width, styles, config);
};

export function ForestPlot(props: ChartProps) {
  const svgRef = useChart(props, draw, { width: 700, height: 420 });
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
