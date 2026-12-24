"use client";

import React from "react";
import * as d3 from "d3";
import { BODY_FONT } from "@/lib/charts/fonts";
import { describeLeftOut } from "@/lib/charts/left-out";
import {
  countAtRisk, kaplanMeier, logRankTest, parseEvents, type SurvivalPoint, type SurvivalRecord,
} from "@/lib/charts/statistics";
import { orderNames } from "@/lib/charts/name-order";
import { pickColumn, readLabel, readNumber, type Row } from "@/lib/charts/values";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import {
  createFrame, drawGrid, drawMessage, drawTitles, drawXAxis, drawYAxis, groupColor, xTickCount, type Frame,
} from "../chart-frame";
import { drawLegend } from "../chart-legend";
import { breakIntoLines, textWidth } from "../chart-notes";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

function readPatients(data: Row[], timeKey: string, eventKey: string, groupKey?: string) {
  const events = parseEvents(data.map((row) => row[eventKey]));
  return data.flatMap((row, index): (SurvivalRecord & { group: string })[] => {
    const time = readNumber(row[timeKey]);
    const event = events[index];
    const group = groupKey ? readLabel(row[groupKey]) : "All patients";
    if (time === null || time < 0 || event === null || group === null) return [];
    return [{ time, event, group }];
  });
}

function drawCurve({ g }: Frame, records: SurvivalRecord[], x: d3.ScaleLinear<number, number>, y: d3.ScaleLinear<number, number>, color: string, lineWidth: number) {
  const { steps, censored } = kaplanMeier(records);
  g.append("path")
    .attr("class", "survival-curve")
    .attr("fill", "none")
    .attr("stroke", color)
    .attr("stroke-width", lineWidth)
    .attr("d", d3.line<SurvivalPoint>().curve(d3.curveStepAfter).x((p) => x(p.time)).y((p) => y(p.survival))(steps));

  // Each "+" is a patient who left the study without an event.
  for (const { time, survival } of censored) {
    g.append("path")
      .attr("class", "censored")
      .attr("stroke", color)
      .attr("stroke-width", 1.5)
      .attr("d", `M${x(time) - 3},${y(survival)}h6M${x(time)},${y(survival) - 3}v6`);
  }
}

interface Group {
  name: string;
  records: SurvivalRecord[];
  color: string;
}

/** The space for the axis title above the table, and the height of one line of the table. */
const AXIS_HEIGHT = 55;
const LINE_HEIGHT = 14;
const riskTableHeight = (lineCount: number) => AXIS_HEIGHT + (lineCount + 1) * LINE_HEIGHT + 8;
const TABLE_FONT_SIZE = 10;
const EDGE = 8;
/** Names that need more than this part of the figure width stand above their numbers instead of next to them. */
const WIDEST_NAMES = 0.36;

/**
 * Writes below each tick of the time axis how many patients of each group are still in the study.
 * Wide names come as a list of lines, which stand above the numbers.
 */
function drawRiskTable({ g, innerHeight, margin }: Frame, groups: Group[], x: d3.ScaleLinear<number, number>, ticks: number[], wideNames: string[][] | null) {
  const table = g.append("g").attr("class", "risk-table").attr("font-family", BODY_FONT).attr("font-size", TABLE_FONT_SIZE);
  const lineY = (line: number) => innerHeight + AXIS_HEIGHT + 6 + line * LINE_HEIGHT;
  table.append("text").attr("x", 0).attr("y", lineY(0)).attr("font-weight", "600").attr("fill", "#374151").text("Number at risk");
  let line = 1;
  groups.forEach(({ name, records, color }, index) => {
    const row = table.append("g").attr("class", "risk-row");
    const write = (text: string, left: number, anchor: string, fill: string) =>
      row.append("text").attr("x", left).attr("y", lineY(line)).attr("text-anchor", anchor).attr("fill", fill).text(text);
    if (!wideNames) write(name, -14, "end", color);
    for (const part of wideNames?.[index] ?? []) {
      write(part, EDGE - margin.left, "start", color);
      line += 1;
    }
    countAtRisk(records, ticks).forEach((count, i) => write(String(count), x(ticks[i]), "middle", "#374151"));
    line += 1;
  });
}

function describeLogRank(groups: Group[]): string {
  const result = logRankTest(groups.map((group) => group.records));
  if (!result) return "Log-rank test: needs two groups and an event while both are in the study";
  const p = result.p < 0.001 ? "p < 0.001" : `p = ${result.p.toPrecision(3)}`;
  return `Log-rank test: χ² = ${result.chiSquare.toFixed(2)}, df = ${result.degrees}, ${p}`;
}

function drawLogRank({ g, innerWidth, innerHeight }: Frame, groups: Group[]) {
  const result = describeLogRank(groups);
  const lines = breakIntoLines(result, innerWidth - 8, textWidth(["m"]));
  const text = g
    .append("text")
    .attr("class", "log-rank")
    .attr("data-text", result)
    .attr("font-family", BODY_FONT)
    .attr("font-size", 11)
    .attr("fill", "#374151");
  lines.forEach((line, i) => text.append("tspan").attr("x", 8).attr("y", innerHeight - 10 - (lines.length - 1 - i) * LINE_HEIGHT).text(line));
}

const draw: DrawChart = (svg, { data, config, styles, annotations }, size) => {
  const timeKey = pickColumn(data, config?.mappings?.time, ["time"]);
  const eventKey = pickColumn(data, config?.mappings?.event, ["event", "status"]);
  if (!timeKey || !eventKey) {
    drawMessage(svg, size, "Choose a time column and an event column (1 = event, 0 = censored).");
    return;
  }

  const patients = readPatients(data, timeKey, eventKey, pickColumn(data, config?.mappings?.group, ["group"]));
  if (patients.length === 0) {
    drawMessage(svg, size, `Choose another event column: "${eventKey}" needs two values, such as 1/0 or died/alive.`);
    return;
  }

  const colorOf = groupColor(styles);
  const byGroup = orderNames([...d3.group(patients, (patient) => patient.group)], styles?.nameOrder?.group, ([name]) => name);
  const groups: Group[] = byGroup.map(([name, records], i) => ({
    name, records, color: colorOf(name, i),
  }));
  const showRiskTable = styles?.showRiskTable !== false;
  // A shared legend has no numbers of patients. They are then only in the table, so the legend stays without it.
  const hasLegend = !styles?.groupColors || !showRiskTable;
  const legend = hasLegend ? groups.map(({ name, records, color }) => ({ label: `${name} (n = ${records.length})`, color })) : [];

  const nameWidth = textWidth(groups.map((group) => group.name), TABLE_FONT_SIZE) + 22;
  const wideNames = nameWidth > size.width * WIDEST_NAMES
    ? groups.map(({ name }) => breakIntoLines(name, size.width - 2 * EDGE, textWidth(["m"], TABLE_FONT_SIZE)))
    : null;
  const leftOut = data.length - patients.length;
  const frame = createFrame(svg, size, styles, {
    notes: [leftOut > 0 ? describeLeftOut(leftOut, ["patient", "patients"], "a time, event or group") : ""],
    legend,
    ...(showRiskTable && { bottom: riskTableHeight(groups.length + (wideNames?.flat().length ?? 0)), left: wideNames ? 0 : nameWidth }),
  });
  const { innerWidth, innerHeight, margin } = frame;
  const x = d3.scaleLinear().domain([0, d3.max(patients, (p) => p.time) || 1]).range([0, innerWidth]);
  const y = d3.scaleLinear().domain([0, 1]).range([innerHeight, 0]);

  drawGrid(frame, y, styles, config);
  const ticks = xTickCount(x, innerWidth, styles?.xTickFontSize, groups.map(({ records }) => String(records.length)));
  // The axis titles stay close to the axes, and the table follows below them.
  const axisFrame = showRiskTable ? { ...frame, margin: { ...margin, bottom: AXIS_HEIGHT } } : frame;
  drawXAxis(axisFrame, d3.axisBottom(x).ticks(ticks), timeKey, styles);
  drawYAxis(axisFrame, d3.axisLeft(y), "Survival probability", styles);
  for (const { records, color } of groups) drawCurve(frame, records, x, y, color, styles?.lineWidth || 2);
  if (showRiskTable) drawRiskTable(frame, groups, x, x.ticks(ticks), wideNames);
  if (styles?.showLogRank) drawLogRank(frame, groups);
  drawLegend(frame, styles);
  renderAnnotations(frame.g, annotations, { xScale: x, yScale: y, innerWidth, innerHeight });
  drawTitles(svg, frame, size.width, styles, config);
};

export function KaplanMeier(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
