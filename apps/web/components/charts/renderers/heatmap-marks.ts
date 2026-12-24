import * as d3 from "d3";
import type { ClusterNode } from "@/lib/charts/clustering";
import { treeSegments } from "@/lib/charts/clustering";
import { BODY_FONT } from "@/lib/charts/fonts";
import type { EditorStyles } from "@/lib/figures/types";
import type { Frame } from "../chart-frame";

const MIDDLE_COLOR = "#F7F7F7";
export const MISSING_COLOR = "#C4C8CE";

export interface ColorScale {
  color: (value: number) => string;
  /** The smallest and the largest value that the colour legend shows. */
  range: [number, number];
}

/**
 * Without a middle point, the colours go from the smallest to the largest value.
 * With a middle point, both sides have the same length. Otherwise -1 could look as strong as +10.
 */
export function createColorScale(values: number[], styles?: EditorStyles): ColorScale {
  const [low, high] = d3.extent(values) as [number, number];
  const lowColor = styles?.colors?.[0] || "#0D7377";
  const highColor = styles?.colors?.[1] || "#E07A5F";
  const middle = styles?.colorMidpoint;
  if (middle === undefined) {
    return { color: d3.scaleSequential(d3.interpolateRgb(lowColor, highColor)).domain([low, high]), range: [low, high] };
  }
  const reach = Math.max(Math.abs(high - middle), Math.abs(low - middle)) || 1;
  const colors = d3.piecewise(d3.interpolateLab, [lowColor, MIDDLE_COLOR, highColor]);
  return {
    color: d3.scaleDiverging(colors).domain([middle - reach, middle, middle + reach]),
    range: [middle - reach, middle + reach],
  };
}

export function drawTree(g: Frame["g"], className: string, tree: ClusterNode | null, toPoint: (along: number, away: number) => [number, number]) {
  if (!tree) return;
  const group = g.append("g").attr("class", className).attr("stroke", "#4B5563").attr("stroke-width", 1);
  for (const { x1, y1, x2, y2 } of treeSegments(tree)) {
    const [fromX, fromY] = toPoint(x1, y1);
    const [toX, toY] = toPoint(x2, y2);
    group.append("line").attr("x1", fromX).attr("y1", fromY).attr("x2", toX).attr("y2", toY);
  }
}

/** Shows which colour stands for which value. The bar is made of steps, which every export format supports. */
export function drawColorLegend({ g, innerHeight }: Frame, { color, range: [low, high] }: ColorScale, left: number, title: string, hasMissing: boolean) {
  const height = Math.min(120, innerHeight);
  const steps = 41;
  const legend = g.append("g").attr("class", "color-legend").attr("transform", `translate(${left},14)`);
  const write = (text: string, x: number, y: number) =>
    legend.append("text").attr("x", x).attr("y", y).attr("font-family", BODY_FONT).attr("font-size", 10).attr("fill", "#374151").text(text);

  for (let i = 0; i < steps; i++) {
    legend.append("rect")
      .attr("y", (height * i) / steps)
      .attr("width", 10)
      .attr("height", height / steps + 0.5)
      .attr("fill", color(high - ((high - low) * i) / (steps - 1)));
  }
  write(title, 0, -9);
  legend.append("g")
    .attr("transform", "translate(10,0)")
    .call(d3.axisRight(d3.scaleLinear().domain([low, high]).range([height, 0])).ticks(4).tickSize(3))
    .attr("font-family", BODY_FONT);
  if (hasMissing) {
    legend.append("rect").attr("y", height + 12).attr("width", 10).attr("height", 10).attr("fill", MISSING_COLOR);
    write("No value", 14, height + 21);
  }
}
