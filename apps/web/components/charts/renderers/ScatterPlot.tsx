"use client";

import React from "react";
import { pickColumn } from "@/lib/charts/values";
import { drawMessage } from "../chart-frame";
import { drawPointCloud } from "../point-cloud";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

const draw: DrawChart = (svg, props, size) => {
  const { data, config } = props;
  const columns = Object.keys(data[0]);
  const x = pickColumn(data, config?.mappings?.x, [columns[0]]);
  const y = pickColumn(data, config?.mappings?.y, [columns[1]]);
  if (!x || !y) return drawMessage(svg, size, "Choose the columns for the x and y axis.");
  drawPointCloud(svg, props, size, {
    x, y, group: pickColumn(data, config?.mappings?.color, []), label: pickColumn(data, config?.mappings?.label, ["label"]),
  });
};

export function ScatterPlot(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
