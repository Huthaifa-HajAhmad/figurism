import * as d3 from "d3";
import type { Pathway } from "@/lib/charts/enrichment";
import { BODY_FONT } from "@/lib/charts/fonts";
import { scalePalette } from "@/lib/color/scale-palettes";
import type { EditorStyles } from "@/lib/figures/types";
import type { Frame } from "../chart-frame";
import { breakIntoLines, textWidth } from "../chart-notes";
import { createColorScale, drawColorLegend, type ColorScale } from "./heatmap-marks";

const RADII = [3, 9] as const;
const PLAIN_RADIUS = 6;
const TITLE_SIZE = 10;
const TITLE_LINE = 12;
/** The legend stands this far from the plot, and its titles are not wider than this. */
const LEGEND_GAP = 18;
const TITLE_ROOM = 96;
/** A figure that is narrower than this has the legends above the plot, so that the names keep enough room. */
const NARROW = 380;
const ABOVE_HEIGHT = 46;
/** Above the plot: the space around the legends, the space between them, and the shortest useful color bar. */
const SIDE_ROOM = 24;
const PART_GAP = 16;
const SHORTEST_BAR = 80;
const BAR_STEPS = 41;

interface LegendPart {
  title: string[];
}

/** How the dots look, and what the legends beside the plot need to explain it. */
export interface DotLook {
  radius: (pathway: Pathway) => number;
  color: (pathway: Pathway) => string;
  sizes: (LegendPart & { values: number[]; radiusOf: (value: number) => number }) | null;
  colors: (LegendPart & { scale: ColorScale }) | null;
  /** True in a narrow figure. Otherwise the legends stand on the right side. */
  isAbove: boolean;
  /** The space beside the plot. */
  width: number;
  /** The space above the plot. */
  height: number;
  /** Above the plot, the color legend starts this far down. It is 0 when both legends fit next to each other. */
  colorTop: number;
}

type Sizes = NonNullable<DotLook["sizes"]>;
type Colors = NonNullable<DotLook["colors"]>;

/** Up to four round numbers between the smallest and the largest one. */
function legendValues(values: number[]): number[] {
  const [low, high] = d3.extent(values) as [number, number];
  const areWhole = values.every(Number.isInteger);
  const round = d3.ticks(low, high, 3).filter((value) => value >= low && value <= high && (!areWhole || Number.isInteger(value))).slice(0, 4);
  return round.length > 1 ? round : [...new Set([low, high])];
}

/** The place of each number behind its dot when the dots stand in a row, and the width of the row. */
function placeSizesInRow({ title, values, radiusOf }: Sizes) {
  let place = 0;
  const starts = values.map((value) => {
    const start = place;
    place += 2 * radiusOf(value) + 3 + textWidth([String(value)], TITLE_SIZE) + 6;
    return start;
  });
  return { starts, width: Math.max(place, textWidth(title, TITLE_SIZE)) };
}

/** Long numbers leave no room beside them, so the color legend then moves below the sizes. */
function findColorTop(sizes: Sizes | null, colors: Colors | null, figureWidth: number): number {
  if (!sizes || !colors) return 0;
  const room = figureWidth - SIDE_ROOM - PART_GAP - placeSizesInRow(sizes).width;
  return room < Math.max(SHORTEST_BAR, textWidth(colors.title, TITLE_SIZE)) ? partHeight(sizes) : 0;
}

const partHeight = (part: LegendPart | null) => (part ? ABOVE_HEIGHT + (part.title.length - 1) * TITLE_LINE : 0);

const breakTitle = (title: string) => breakIntoLines(title, TITLE_ROOM, textWidth(["m"], TITLE_SIZE));

export function planDots(pathways: Pathway[], titles: { size: string; color: string }, figureWidth: number, styles?: EditorStyles): DotLook {
  const paletteStyles = { paletteId: styles?.paletteId };
  const counts = pathways.flatMap(({ size }) => size ?? []);
  const strengths = pathways.flatMap(({ strength }) => strength ?? []);
  // The area shows the number, because the eye compares areas. The smallest dot stays large enough to show its color.
  const radiusOf = d3.scaleSqrt().domain([0, d3.max(counts) || 1]).range(RADII);
  const scale = strengths.length > 0 ? createColorScale(strengths, paletteStyles) : null;
  const plainColor = d3.piecewise(d3.interpolateLab, scalePalette(paletteStyles).colors)(0.7);
  const sizes = counts.length > 0 ? { title: breakTitle(titles.size), values: legendValues(counts), radiusOf } : null;
  const colors = scale && { title: breakTitle(titles.color), scale };
  const colorTop = findColorTop(sizes, colors, figureWidth);
  const widest = Math.max(textWidth([...(sizes?.title ?? []), ...(colors?.title ?? [])], TITLE_SIZE), 2 * RADII[1] + 40);
  return {
    radius: ({ size }) => (size === null ? PLAIN_RADIUS : radiusOf(size)),
    color: ({ strength }) => (strength === null || !scale ? plainColor : scale.color(strength)),
    sizes,
    colors,
    isAbove: figureWidth < NARROW,
    width: sizes || colors ? LEGEND_GAP + widest + 6 : 0,
    height: Math.max(partHeight(sizes), colorTop + partHeight(colors)),
    colorTop,
  };
}

function writeText(g: Frame["g"], text: string, x: number, y: number) {
  return g.append("text").attr("x", x).attr("y", y).attr("font-family", BODY_FONT).attr("font-size", TITLE_SIZE).attr("fill", "#374151").text(text);
}

function writeTitle(g: Frame["g"], title: string[]): number {
  title.forEach((line, i) => writeText(g, line, 0, i * TITLE_LINE));
  return (title.length - 1) * TITLE_LINE;
}

/** Explains the size of the dots, below or beside each other, and gives the space that it needs. */
function drawSizeLegend(g: Frame["g"], sizes: Sizes, isRow: boolean): number {
  const { title, values, radiusOf } = sizes;
  const row = placeSizesInRow(sizes);
  const legend = g.append("g").attr("class", "size-legend");
  const top = writeTitle(legend, title) + 6;
  let place = 0;
  values.forEach((value, i) => {
    const radius = radiusOf(value);
    const height = isRow ? 2 * RADII[1] : Math.max(2 * radius + 3, TITLE_LINE);
    const [cx, cy] = isRow ? [row.starts[i] + radius, top + height / 2] : [RADII[1], top + place + height / 2];
    const textX = isRow ? cx + radius + 3 : 2 * RADII[1] + 6;
    legend.append("circle").attr("cx", cx).attr("cy", cy).attr("r", radius).attr("fill", "none").attr("stroke", "#4B5563");
    writeText(legend, String(value), textX, cy + 3.5).attr("class", "size-label");
    place += height;
  });
  return isRow ? row.width : top + place;
}

/** The colours from left to right, with their numbers below. */
function drawColorRow(g: Frame["g"], { title, scale: { color, range: [low, high] } }: Colors, width: number) {
  const legend = g.append("g").attr("class", "color-legend");
  const top = writeTitle(legend, title) + 5;
  for (let i = 0; i < BAR_STEPS; i++) {
    legend.append("rect").attr("x", (width * i) / BAR_STEPS).attr("y", top).attr("width", width / BAR_STEPS + 0.5).attr("height", 8)
      .attr("fill", color(low + ((high - low) * i) / (BAR_STEPS - 1)));
  }
  legend.append("g")
    .attr("transform", `translate(0,${top + 8})`)
    .call(d3.axisBottom(d3.scaleLinear().domain([low, high]).range([0, width])).ticks(3).tickSize(3))
    .attr("font-family", BODY_FONT);
}

/** Both legends over the whole width of the figure, next to each other or in two rows. */
function drawAbove({ g, margin, innerWidth }: Frame, { sizes, colors, height, colorTop }: DotLook) {
  const group = g.append("g").attr("transform", `translate(${8 - margin.left},${10 - height})`);
  const sizeWidth = sizes ? drawSizeLegend(group, sizes, true) + PART_GAP : 0;
  const used = colorTop > 0 ? 0 : sizeWidth;
  const room = margin.left + innerWidth + margin.right - SIDE_ROOM - used;
  if (colors) drawColorRow(group.append("g").attr("transform", `translate(${used},${colorTop})`), colors, Math.min(140, room));
}

function drawBeside(frame: Frame, { sizes, colors }: DotLook) {
  const group = frame.g.append("g").attr("transform", `translate(${frame.innerWidth + LEGEND_GAP},8)`);
  const used = sizes ? drawSizeLegend(group, sizes, false) + 22 : 0;
  if (!colors) return;
  const title = group.append("g").attr("transform", `translate(0,${used})`);
  // The colour legend of a heatmap leaves 14 units above its bar, for a title of one line.
  const top = used + writeTitle(title, colors.title) - 4;
  const innerHeight = Math.max(30, frame.innerHeight - top - 22);
  drawColorLegend({ ...frame, innerHeight, g: group.append("g").attr("transform", `translate(0,${top})`) }, colors.scale, 0, "", false);
}

export const drawDotLegends = (frame: Frame, look: DotLook) => (look.isAbove ? drawAbove : drawBeside)(frame, look);
