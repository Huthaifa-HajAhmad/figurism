"use client";

import React from "react";
import * as d3 from "d3";
import { kaplanMeier, parseEvents, type SurvivalPoint, type SurvivalRecord } from "@/lib/charts/statistics";
import { pickColumn, readLabel, readNumber, type Row } from "@/lib/charts/values";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import {
  CHART_COLORS, createFrame, drawGrid, drawLegend, drawMessage, drawTitles, drawXAxis, drawYAxis, legendWidth, type Frame,
} from "../chart-frame";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

function readPatients(data: Row[], timeKey: string, eventKey: string, groupKey?: string) {
  const events = parseEvents(data.map((row) => row[eventKey]));
  return data.flatMap((row, index): (SurvivalRecord & { group: string })[] => {
    const time = readNumber(row[timeKey]);
    const event = events[index];
    if (time === null || time < 0 || event === null) return [];
    return [{ time, event, group: (groupKey && readLabel(row[groupKey])) || "All patients" }];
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

const draw: DrawChart = (svg, { data, config, styles, annotations }, size) => {
  const timeKey = pickColumn(data, config?.mappings?.time, ["time"]);
  const eventKey = pickColumn(data, config?.mappings?.event, ["event", "status"]);
  if (!timeKey || !eventKey) {
    drawMessage(svg, size, "Choose a time column and an event column (1 = event, 0 = censored).");
    return;
  }

  const patients = readPatients(data, timeKey, eventKey, pickColumn(data, config?.mappings?.group, ["group"]));
  if (patients.length === 0) {
    drawMessage(svg, size, `Choose another event column: "${eventKey}" has no values such as 1/0 or died/alive.`);
    return;
  }

  const groups = [...d3.group(patients, (patient) => patient.group)];
  const colors = styles?.colors?.length ? styles.colors : CHART_COLORS;
  const legend = groups.map(([name, records], i) => ({
    label: `${name} (n = ${records.length})`,
    color: colors[i % colors.length] as string,
  }));

  const frame = createFrame(svg, size, styles, { right: legendWidth(legend.map((item) => item.label)) });
  const { innerWidth, innerHeight } = frame;
  const x = d3.scaleLinear().domain([0, d3.max(patients, (p) => p.time) || 1]).range([0, innerWidth]);
  const y = d3.scaleLinear().domain([0, 1]).range([innerHeight, 0]);

  drawGrid(frame, y, styles, config);
  drawXAxis(frame, d3.axisBottom(x), timeKey, styles);
  drawYAxis(frame, d3.axisLeft(y), "Survival probability", styles);
  groups.forEach(([, records], i) => drawCurve(frame, records, x, y, legend[i].color, styles?.lineWidth || 2));
  drawLegend(frame, legend, styles);
  renderAnnotations(frame.g, annotations, { xScale: x, yScale: y, innerWidth, innerHeight });
  drawTitles(svg, frame, size.width, styles, config);
};

export function KaplanMeier(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
