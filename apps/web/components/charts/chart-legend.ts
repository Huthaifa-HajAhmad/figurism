import { BODY_FONT } from "@/lib/charts/fonts";
import type { EditorStyles } from "@/lib/figures/types";
import type { Frame } from "./chart-frame";
import { breakIntoLines, textWidth } from "./chart-notes";

export interface LegendItem {
  label: string;
  color: string;
}

/** The place of one legend item: the middle of its first line, at the left end of its colour mark. */
export interface LegendPlace {
  /** The whole name. A name that is wider than the figure is broken into lines. */
  label: string;
  lines: string[];
  color: string;
  x: number;
  y: number;
}

/** The plot keeps at least this part of the width of the figure. */
export const SMALLEST_PLOT = 0.3;

export const LEGEND_FONT_SIZE = 11;
export const TEXT_START = 19;
export const LINE_HEIGHT = 15;
/** The distance between two items: below each other on the right side, and next to each other above the plot. */
const ITEM_HEIGHT = 18;
const ITEM_GAP = 14;
const EDGE = 8;

/** The space that a legend needs on the right side. 0 means that the plot would get too narrow, so the legend stands above it. */
export function legendRoom(items: LegendItem[], figureWidth: number, left: number): number {
  const room = 36 + textWidth(items.map(({ label }) => label), LEGEND_FONT_SIZE);
  return items.length > 0 && left + room <= figureWidth * (1 - SMALLEST_PLOT) ? room : 0;
}

/** Puts the items below each other, to the right of the plot. Many items move closer together to stay in the figure. */
export function placeBeside(items: LegendItem[], plotWidth: number, height: number): LegendPlace[] {
  const step = Math.min(ITEM_HEIGHT, (height - EDGE) / items.length);
  return items.map(({ label, color }, index) => ({ label, lines: [label], color, x: plotWidth + 12, y: index * step + EDGE }));
}

/** Fills rows from left to right over the whole width of the figure. A name that is wider than the figure gets several lines. */
export function placeAbove(items: LegendItem[], figureWidth: number): { places: LegendPlace[]; height: number } {
  const right = figureWidth - EDGE;
  let [x, top, rowHeight] = [EDGE, 0, 0];
  const places = items.map(({ label, color }) => {
    const lines = breakIntoLines(label, right - EDGE - TEXT_START, textWidth(["m"], LEGEND_FONT_SIZE));
    const width = TEXT_START + textWidth(lines, LEGEND_FONT_SIZE);
    if (x > EDGE && x + width > right) [x, top, rowHeight] = [EDGE, top + rowHeight, 0];
    const place = { label, lines, color, x, y: top + LINE_HEIGHT / 2 };
    x += width + ITEM_GAP;
    rowHeight = Math.max(rowHeight, lines.length * LINE_HEIGHT);
    return place;
  });
  return { places, height: items.length > 0 ? top + rowHeight + EDGE : 0 };
}

/** Lists the groups with their colours, at the places that layoutFrame found for them. */
export function drawLegend({ g, legend }: Frame, styles?: EditorStyles) {
  for (const { lines, color, x, y } of legend) {
    const item = g.append("g").attr("class", "legend-item").attr("transform", `translate(${x},${y})`);
    item.append("line").attr("x2", 14).attr("stroke", color).attr("stroke-width", 3);
    const text = item
      .append("text")
      .attr("font-family", styles?.fontFamily || BODY_FONT)
      .attr("font-size", LEGEND_FONT_SIZE)
      .attr("fill", "#374151");
    lines.forEach((line, i) => text.append("tspan").attr("x", TEXT_START).attr("y", 4 + i * LINE_HEIGHT).text(line));
  }
}
