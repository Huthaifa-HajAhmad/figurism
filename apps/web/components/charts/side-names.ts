import * as d3 from "d3";
import type { EditorStyles } from "@/lib/figures/types";
import { drawYAxis, type Frame } from "./chart-frame";
import { breakIntoLines, textWidth } from "./chart-notes";

/** The distance between the lines of a name, for each unit of its font size. */
export const NAME_LINE = 1.15;

/** The space between the names and the plot. */
export const NAME_GAP = 10;

export interface SideNames {
  fontSize: number;
  /** Each name, broken into lines. */
  lines: string[][];
  width: number;
  /** The number of names that lost their end. */
  shortened: number;
}

/**
 * Fits the names beside the rows of a chart. A name that is wider than the room gets several lines. When the row is too
 * low for them, all names get smaller, and only at the smallest size of the journal a name loses its end.
 */
export function fitSideNames(names: string[], room: { width: number; rowHeight: number }, wanted: number, smallest: number): SideNames {
  const breakAt = (fontSize: number) => names.map((name) => breakIntoLines(name, room.width, textWidth(["m"], fontSize)));
  const fits = (fontSize: number) => Math.max(...breakAt(fontSize).map((lines) => lines.length)) * fontSize * NAME_LINE <= room.rowHeight;
  const fontSize = [wanted, (wanted + smallest) / 2].find((size) => size >= smallest && fits(size)) ?? smallest;
  const most = Math.max(1, Math.floor(room.rowHeight / (fontSize * NAME_LINE)));
  const whole = breakAt(fontSize);
  const lines = whole.map((parts) => (parts.length <= most ? parts : [...parts.slice(0, most - 1), `${parts[most - 1].slice(0, -1).trimEnd()}…`]));
  return { fontSize, lines, width: textWidth(lines.flat(), fontSize), shortened: whole.filter((parts) => parts.length > most).length };
}

/** A note about names that lost their end. The text is empty when all are whole. */
export const describeShortened = (count: number) =>
  count === 0 ? "" : `${count === 1 ? "1 name is" : `${count} names are`} shortened, because the rows are too low`;

/** The y axis with the names, one for each number of the scale. An axis of D3 writes only one line for each name. */
export function drawSideNames(frame: Frame, y: d3.ScaleBand<number>, title: string, names: SideNames, styles?: EditorStyles) {
  drawYAxis(frame, d3.axisLeft(y).tickSize(0).tickPadding(NAME_GAP), title, { ...styles, yTickFontSize: names.fontSize });
  frame.g.selectAll<SVGTextElement, number>(".y-axis .tick text").text(null).attr("dy", null).each(function (index) {
    const lines = names.lines[index];
    const lineHeight = names.fontSize * NAME_LINE;
    const first = names.fontSize * 0.35 - ((lines.length - 1) / 2) * lineHeight;
    d3.select(this).selectAll("tspan").data(lines).join("tspan")
      .attr("x", -NAME_GAP).attr("y", (_, i) => first + i * lineHeight).text((line) => line);
  });
}
