import * as d3 from "d3";
import { BODY_FONT, TITLE_FONT } from "@/lib/charts/fonts";
import { distinctColors } from "@/lib/color/distinct-colors";
import type { EditorStyles } from "@/lib/figures/types";
import { legendRoom, placeAbove, placeBeside, SMALLEST_PLOT, type LegendItem, type LegendPlace } from "./chart-legend";
import { breakIntoLines, NOTE_LINE, textWidth } from "./chart-notes";

/**
 * The parts that charts share around the data: margins, axes, titles, limits and messages.
 * They read the editor's style settings, so a setting works the same way in every chart that uses them.
 */

type Group = d3.Selection<SVGGElement, unknown, null, undefined>;
type Svg = d3.Selection<SVGSVGElement, unknown, null, undefined>;

/** For marks that are not remarkable, such as genes that did not change. */
export const QUIET_COLOR = "#BDC3C7";

export const CHART_COLORS = ["#0D7377", "#E07A5F", "#3D405B", "#F4A261", "#2A9D8F", "#8B5CF6"];

/** For groups that a shared legend does not name. */
const NEUTRAL_COLOR = "#374151";

/** The colour of each group: the next one of the palette, or the one that all panels of a composed figure share. */
export function groupColor(styles?: EditorStyles): (name: string, index: number) => string {
  const palette = distinctColors(styles?.colors?.length ? styles.colors : CHART_COLORS);
  const shared = styles?.groupColors;
  return (name, index) => (shared ? shared[name] ?? NEUTRAL_COLOR : palette[index % palette.length]);
}

export interface Frame {
  g: Group;
  innerWidth: number;
  innerHeight: number;
  margin: { top: number; right: number; bottom: number; left: number };
  /** The space for the figure title, at the top. Notes and other marks between the title and the plot come below it. */
  titleHeight: number;
  /** The place of each legend item, inside "g". drawLegend uses it. */
  legend: LegendPlace[];
}

/** Tilts category names that are too long to stand next to each other. */
export function categoryRotation(names: string[], chartWidth: number): number {
  return textWidth(names) > (chartWidth * 0.75) / names.length ? -35 : 0;
}

/** The space below the plot for the axis labels and the axis title. */
export function xAxisHeight(names: string[], rotation: number, fontSize?: number): number {
  return Math.sin((Math.abs(rotation) * Math.PI) / 180) * textWidth(names, fontSize) + 40;
}

interface NeededSpace {
  top?: number;
  right?: number;
  left?: number;
  bottom?: number;
  /** Short explanations above the plot, for example which error the bars show. Empty texts are skipped. */
  notes?: string[];
  /** The names and colours of the groups. The legend stands on the right side, or above the plot when there is too little room. */
  legend?: LegendItem[];
}

/**
 * Creates the plotting area and writes the notes above it. "needed" is the space that labels need,
 * even if the user set a smaller margin.
 */
export function createFrame(
  svg: Svg,
  size: { width: number; height: number },
  styles: EditorStyles | undefined,
  needed: NeededSpace = {}
): Frame {
  const titleHeight = styles?.marginTop ?? 45;
  const margin = {
    top: Math.max(titleHeight, needed.top ?? 0),
    right: Math.max(styles?.marginRight ?? 30, needed.right ?? 0),
    bottom: Math.max(styles?.marginBottom ?? 55, needed.bottom ?? 0),
    left: Math.max(styles?.marginLeft ?? 65, needed.left ?? 0),
  };
  const legend = needed.legend ?? [];
  const roomBeside = legendRoom(legend, size.width, margin.left);
  margin.right = Math.max(margin.right, roomBeside);
  // Long labels in a small thumbnail must not use up the whole chart.
  const innerWidth = Math.max(size.width * SMALLEST_PLOT, size.width - margin.left - margin.right);
  margin.left = Math.min(margin.left, size.width - innerWidth);
  const notes = (needed.notes ?? []).filter(Boolean).map((text) => ({ text, lines: breakIntoLines(text, margin.left + innerWidth - 8) }));
  // One line fits between the title and the plot. More lines move the plot down.
  margin.top += Math.max(0, notes.flatMap(({ lines }) => lines).length - 1) * NOTE_LINE;
  const above = roomBeside === 0 ? placeAbove(legend, size.width) : { places: [], height: 0 };
  margin.top += above.height;
  const innerHeight = Math.max(20, size.height - margin.top - margin.bottom);
  const frame = {
    g: svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`),
    innerWidth,
    innerHeight,
    margin,
    titleHeight,
    legend: roomBeside > 0
      ? placeBeside(legend, innerWidth, innerHeight + margin.bottom)
      : above.places.map((place) => ({ ...place, x: place.x - margin.left, y: place.y - above.height })),
  };
  drawNotes(frame, notes, styles);
  return frame;
}

/** Writes the notes above the plot, on the right side. */
function drawNotes({ g, innerWidth, margin, titleHeight }: Frame, notes: { text: string; lines: string[] }[], styles?: EditorStyles) {
  let y = titleHeight - margin.top - 5;
  for (const { text, lines } of notes) {
    const note = g
      .append("text")
      .attr("class", "note")
      .attr("data-text", text)
      .attr("text-anchor", "end")
      .attr("font-family", styles?.fontFamily || BODY_FONT)
      .attr("font-size", 10)
      .attr("fill", "#4B5563");
    for (const line of lines) {
      note.append("tspan").attr("x", innerWidth).attr("y", y).text(line);
      y += NOTE_LINE;
    }
  }
}

/** About one number for every 24 pixels, so that the numbers of a low plot do not cover each other. */
const yTickCount = (innerHeight: number) => Math.max(2, Math.min(10, Math.floor(innerHeight / 24)));

export function drawGrid({ g, innerWidth, innerHeight }: Frame, yScale: d3.AxisScale<d3.NumberValue>, styles?: EditorStyles, config?: { showGrid?: boolean }) {
  if (styles?.showGrid === false || config?.showGrid === false) return;
  const grid = g.append("g").attr("class", "grid").call(
    d3.axisLeft(yScale).ticks(yTickCount(innerHeight)).tickSize(-innerWidth).tickFormat(() => "")
  );
  // D3 also draws a frame line (".domain") for every axis. The grid only needs the lines at the ticks.
  grid.select(".domain").remove();
  grid
    .selectAll("line")
    .attr("stroke", styles?.gridColor || "#E5E7EB")
    .attr("stroke-dasharray", styles?.gridStyle === "solid" ? "none" : "3,3");
}

type NumberScale = Pick<d3.ScaleLinear<number, number>, "ticks" | "tickFormat">;

/** How many numbers, up to 10, stand next to each other below the plot. "others" are texts at the same places. */
export function xTickCount(scale: NumberScale, innerWidth: number, fontSize = 11, others: string[] = []): number {
  const fits = (count: number) => {
    const labels = scale.ticks(count).map(scale.tickFormat(count));
    return labels.length * (textWidth([...labels, ...others], fontSize) + 8) <= innerWidth;
  };
  return d3.range(10, 2, -1).find(fits) ?? 2;
}

export function drawXAxis(frame: Frame, axis: d3.Axis<any>, title: string, styles?: EditorStyles, defaultRotation = 0) {
  const { g, innerWidth, innerHeight, margin } = frame;
  const rotation = styles?.xTickRotation || defaultRotation;
  // An axis with names has no choice of ticks. Some charts choose the ticks themselves.
  const scale = axis.scale<d3.AxisScale<any> & Partial<NumberScale>>();
  const isOpen = axis.tickValues() === null && axis.tickArguments().length === 0;
  if (isOpen && scale.ticks) axis.ticks(xTickCount(scale as NumberScale, innerWidth, styles?.xTickFontSize));
  const labels = g
    .append("g")
    .attr("class", "x-axis")
    .attr("transform", `translate(0,${innerHeight})`)
    .call(axis)
    .selectAll("text")
    .attr("font-family", styles?.fontFamily || BODY_FONT)
    .attr("font-size", styles?.xTickFontSize || 11)
    .attr("fill", styles?.xTickColor || "#4B5563");

  if (rotation !== 0) {
    labels
      .attr("transform", `rotate(${rotation})`)
      .attr("text-anchor", rotation < 0 ? "end" : "start")
      .attr("dx", rotation < 0 ? "-.8em" : ".8em")
      .attr("dy", ".15em");
  }

  g.append("text")
    .attr("class", "axis-title")
    .attr("x", innerWidth / 2)
    .attr("y", innerHeight + Math.max(32, margin.bottom - 14))
    .attr("text-anchor", "middle")
    .attr("font-family", styles?.fontFamily || BODY_FONT)
    .attr("font-size", styles?.xAxisFontSize || 12)
    .attr("font-weight", "600")
    .attr("fill", styles?.xAxisColor || "#374151")
    .text(styles?.xAxisTitle || title);
}

export function drawYAxis(frame: Frame, axis: d3.Axis<any>, title: string, styles?: EditorStyles) {
  const { g, innerHeight, margin } = frame;
  g.append("g")
    .attr("class", "y-axis")
    // An axis with names has no choice of ticks and ignores this number.
    .call(axis.ticks(yTickCount(innerHeight)))
    .selectAll("text")
    .attr("font-family", styles?.fontFamily || BODY_FONT)
    .attr("font-size", styles?.yTickFontSize || 11)
    .attr("fill", styles?.yTickColor || "#4B5563");

  const text = styles?.yAxisTitle || title;
  // A title that is longer than the plot is high goes further down, not up into the legend and the notes.
  // It gets smaller when the space below is not enough either.
  const fontSize = Math.min(styles?.yAxisFontSize || 12, (innerHeight + margin.bottom) / textWidth([text], 1));
  const middle = Math.max(innerHeight / 2, textWidth([text], fontSize) / 2);

  g.append("text")
    .attr("class", "axis-title")
    .attr("transform", "rotate(-90)")
    .attr("x", -middle)
    .attr("y", -margin.left + 16)
    .attr("text-anchor", "middle")
    .attr("font-family", styles?.fontFamily || BODY_FONT)
    .attr("font-size", fontSize)
    .attr("font-weight", "600")
    .attr("fill", styles?.yAxisColor || "#374151")
    .text(text);
}

/** Draws the figure title and the panel letter, for example "(A)". */
export function drawTitles(svg: Svg, frame: Frame, width: number, styles?: EditorStyles, config?: { title?: string }) {
  if (styles?.panelLetter) {
    svg
      .append("text")
      .attr("x", 16)
      .attr("y", 26)
      .attr("font-family", TITLE_FONT)
      .attr("font-size", 18)
      .attr("font-weight", "bold")
      .attr("fill", "#111827")
      .text(styles.panelLetter);
  }

  const title = config?.title || styles?.title;
  if (!title) return;
  // The title is centred, so the space for the panel letter is needed on both sides.
  const widestFontSize = (width - 2 * 45) / (title.length * 0.5);
  svg
    .append("text")
    .attr("x", width / 2)
    .attr("y", frame.titleHeight / 2 + 5)
    .attr("text-anchor", "middle")
    .attr("font-family", TITLE_FONT)
    .attr("font-size", Math.max(9, Math.min(styles?.titleFontSize || 16, widestFontSize)))
    .attr("fill", styles?.titleColor || "#111827")
    .text(title);
}

/** Draws the limits that the user switched on in the editor. */
export function drawUserLimits(
  { g, innerWidth, innerHeight }: Frame,
  styles: EditorStyles | undefined,
  scales: { x?: (value: number) => number; y: (value: number) => number }
) {
  if (!styles?.showThresholds) return;
  const color = styles.thresholdColor || "#EF4444";
  if (styles.thresholdY !== undefined) {
    const y = scales.y(styles.thresholdY);
    drawLimit(g, [0, y], [innerWidth, y], color);
  }
  if (scales.x && styles.thresholdX !== undefined) {
    const x = scales.x(styles.thresholdX);
    drawLimit(g, [x, 0], [x, innerHeight], color);
  }
}

/** Draws a dashed line for a limit, such as p = 0.05. */
export function drawLimit(g: Group, from: [number, number], to: [number, number], color: string) {
  return g.append("line")
    .attr("class", "threshold")
    .attr("x1", from[0]).attr("y1", from[1])
    .attr("x2", to[0]).attr("y2", to[1])
    .attr("stroke", color)
    .attr("stroke-dasharray", "4,4");
}

/** Replaces the chart with an explanation. An empty or wrong chart would leave the user guessing. */
export function drawMessage(svg: Svg, size: { width: number; height: number }, message: string) {
  svg
    .append("text")
    .attr("class", "message")
    .attr("x", size.width / 2)
    .attr("y", size.height / 2)
    .attr("text-anchor", "middle")
    .attr("font-family", BODY_FONT)
    .attr("font-size", 12)
    .attr("fill", "#6B7280")
    .text(message);
}
