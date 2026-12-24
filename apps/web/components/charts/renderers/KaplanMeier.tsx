"use client";

import React from "react";
import * as d3 from "d3";
import { BODY_FONT } from "@/lib/charts/fonts";
import { describeLeftOut } from "@/lib/charts/left-out";
import {
  countAtRisk, kaplanMeier, logRankTest, parseEvents, type SurvivalPoint, type SurvivalRecord,
} from "@/lib/charts/statistics";
import { pickColumn, readLabel, readNumber, type Row } from "@/lib/charts/values";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import {
  createFrame, drawGrid, drawLegend, drawMessage, drawTitles, drawXAxis, drawYAxis, groupColor, legendWidth, textWidth, xTickCount,
  type Frame,
} from "../chart-frame";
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
const riskTableHeight = (groupCount: number) => AXIS_HEIGHT + (groupCount + 1) * LINE_HEIGHT + 8;

/** Writes below each tick of the time axis how many patients of each group are still in the study. */
function drawRiskTable({ g, innerHeight }: Frame, groups: Group[], x: d3.ScaleLinear<number, number>, ticks: number[]) {
  const table = g.append("g").attr("class", "risk-table").attr("font-family", BODY_FONT).attr("font-size", 10);
  const lineY = (line: number) => innerHeight + AXIS_HEIGHT + 6 + line * LINE_HEIGHT;
  table.append("text").attr("x", 0).attr("y", lineY(0)).attr("font-weight", "600").attr("fill", "#374151").text("Number at risk");
  groups.forEach(({ name, records, color }, index) => {
    const row = table.append("g").attr("class", "risk-row");
    const write = (text: string, left: number, anchor: string, fill: string) =>
      row.append("text").attr("x", left).attr("y", lineY(index + 1)).attr("text-anchor", anchor).attr("fill", fill).text(text);
    write(name, -14, "end", color);
    countAtRisk(records, ticks).forEach((count, i) => write(String(count), x(ticks[i]), "middle", "#374151"));
  });
}

function describeLogRank(groups: Group[]): string {
  const result = logRankTest(groups.map((group) => group.records));
  if (!result) return "Log-rank test: needs two groups and an event while both are in the study";
  const p = result.p < 0.001 ? "p < 0.001" : `p = ${result.p.toPrecision(3)}`;
  return `Log-rank test: χ² = ${result.chiSquare.toFixed(2)}, df = ${result.degrees}, ${p}`;
}

function drawLogRank({ g, innerHeight }: Frame, groups: Group[]) {
  g.append("text")
    .attr("class", "log-rank")
    .attr("x", 8)
    .attr("y", innerHeight - 10)
    .attr("font-family", BODY_FONT)
    .attr("font-size", 11)
    .attr("fill", "#374151")
    .text(describeLogRank(groups));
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
  const groups: Group[] = [...d3.group(patients, (patient) => patient.group)].map(([name, records], i) => ({
    name, records, color: colorOf(name, i),
  }));
  const showRiskTable = styles?.showRiskTable !== false;
  // A shared legend has no numbers of patients. They are then only in the table, so the legend stays without it.
  const hasLegend = !styles?.groupColors || !showRiskTable;
  const legend = hasLegend ? groups.map(({ name, records, color }) => ({ label: `${name} (n = ${records.length})`, color })) : [];

  const leftOut = data.length - patients.length;
  const frame = createFrame(svg, size, styles, {
    notes: [leftOut > 0 ? describeLeftOut(leftOut, ["patient", "patients"], "a time, event or group") : ""],
    right: hasLegend ? legendWidth(legend.map((item) => item.label)) : 0,
    ...(showRiskTable && { bottom: riskTableHeight(groups.length), left: textWidth(groups.map((group) => group.name), 10) + 22 }),
  });
  const { innerWidth, innerHeight, margin } = frame;
  const x = d3.scaleLinear().domain([0, d3.max(patients, (p) => p.time) || 1]).range([0, innerWidth]);
  const y = d3.scaleLinear().domain([0, 1]).range([innerHeight, 0]);

  drawGrid(frame, y, styles, config);
  const ticks = xTickCount(x, innerWidth, styles?.xTickFontSize, groups.map(({ records }) => String(records.length)));
  // The axis title stays close to the axis, and the table follows below it.
  drawXAxis(showRiskTable ? { ...frame, margin: { ...margin, bottom: AXIS_HEIGHT } } : frame, d3.axisBottom(x).ticks(ticks), timeKey, styles);
  drawYAxis(frame, d3.axisLeft(y), "Survival probability", styles);
  for (const { records, color } of groups) drawCurve(frame, records, x, y, color, styles?.lineWidth || 2);
  if (showRiskTable) drawRiskTable(frame, groups, x, x.ticks(ticks));
  if (styles?.showLogRank) drawLogRank(frame, groups);
  drawLegend(frame, legend, styles);
  renderAnnotations(frame.g, annotations, { xScale: x, yScale: y, innerWidth, innerHeight });
  drawTitles(svg, frame, size.width, styles, config);
};

export function KaplanMeier(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
