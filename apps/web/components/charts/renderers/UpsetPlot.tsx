"use client";

import React from "react";
import * as d3 from "d3";
import { BODY_FONT } from "@/lib/charts/fonts";
import { chooseOverlaps, MOST_SETS, readOverlaps, USUAL_OVERLAPS, type Overlap, type Overlaps } from "@/lib/charts/overlaps";
import { smallestText } from "@/lib/charts/print-scale";
import { pickColumn } from "@/lib/charts/values";
import type { EditorStyles } from "@/lib/figures/types";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import { createFrame, drawMessage, drawTitles, drawXAxis, drawYAxis, groupColor, type Frame } from "../chart-frame";
import { textWidth } from "../chart-notes";
import { layoutFrame, UPSET_BOTTOM_MARGIN } from "../frame-layout";
import { describeShortened, fitSideNames, NAME_GAP, NAME_LINE } from "../side-names";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

const TEXT_SIZE = 11;
const TEXT_COLOR = "#374151";
const EMPTY_COLOR = "#D1D5DB";
/** The part of the figure that the names of the lists can use, and the part of the plot for the bars with their sizes. */
const NAME_ROOM = 0.3;
const SIZE_ROOM = 0.24;
/** The usual height of a list, and the part of the plot that all lists can use. */
const ROW_HEIGHT = 20;
const LISTS_ROOM = 0.5;
/** The space between the bars and the lists, which also holds the lowest number of the axis. */
const SPACE = 10;
/** The room for the highest number above its bar. */
const COUNT_ROOM = 16;
/** With lower bars, the numbers of the axis would cover each other. The title of the axis stands beside them. */
const LOWEST_BARS = 28;
const TITLE_ROOM = 24;
/** The shortest bar that can still show the size of the largest list. */
const SHORTEST_SIZE_BAR = 16;
const SIZE_TITLE = "List size";
/** No numbers stand below the lists, so there is only the title of the axis at this distance. */
const TITLE_BELOW = 18;

const writeCount = d3.format(",d");

interface Size {
  width: number;
  height: number;
}

/** The widths: names and numbers of the axis on the left, the combinations, and the sizes of the lists on the right. */
function planWidths({ sets, overlaps }: Overlaps, narrow: EditorStyles, size: Size, nameSize: number) {
  // The height of the rows decides later how the names are broken, so there is room for the widest line.
  const names = Math.min(size.width * NAME_ROOM, textWidth(sets.map(({ name }) => name), nameSize)) + NAME_GAP;
  const numbers = textWidth([writeCount(overlaps[0].count)], nameSize) + 10;
  const left = Math.max(names, numbers) + TITLE_ROOM;
  const { innerWidth, margin } = layoutFrame(size, narrow, { left });
  // In a narrow figure, the space on the right is smaller than the margin.
  const right = size.width - margin.left - innerWidth;
  const sizeRoom = SPACE + Math.max(textWidth([SIZE_TITLE], TEXT_SIZE) - right + 2, SHORTEST_SIZE_BAR + textWidth(sets.map((set) => String(set.size)), nameSize) + 4);
  // The numbers above the bars must not touch each other.
  const columnWidth = Math.max(8, textWidth(overlaps.map(({ count }) => String(count)), TEXT_SIZE) + 4);
  return { left, columnWidth, listsWidth: innerWidth - Math.max(innerWidth * SIZE_ROOM, sizeRoom) };
}

/** Divides the plot: combinations at the top left, the lists below them, and the sizes of the lists on the right. null when the figure is too small. */
function planParts({ styles, journalPreset }: ChartProps, found: Overlaps, columns: { item: string; set: string }, size: Size) {
  const { sets, overlaps, notes } = found;
  const smallest = smallestText(journalPreset);
  const nameSize = styles?.yTickFontSize || TEXT_SIZE;
  const fitNames = (rowHeight: number) => fitSideNames(sets.map(({ name }) => name), { width: size.width * NAME_ROOM, rowHeight }, nameSize, smallest);
  const narrow = { ...styles, marginLeft: 0, marginBottom: styles?.marginBottom ?? UPSET_BOTTOM_MARGIN };
  const { left, columnWidth, listsWidth } = planWidths(found, narrow, size, nameSize);
  const wanted = Math.max(1, Math.floor(styles?.maxOverlaps ?? USUAL_OVERLAPS));
  const { shown, note } = chooseOverlaps(overlaps, Math.min(wanted, Math.max(1, Math.floor(listsWidth / columnWidth))), columns.item);
  const layOut = (shortened: number) => {
    const needed = { left, notes: [`Each entry of "${columns.item}" counts once, in the exact combination of its lists`, note, ...notes, describeShortened(shortened)] };
    const height = layoutFrame(size, narrow, needed).innerHeight;
    const rowHeight = Math.max(smallest * NAME_LINE, Math.min(ROW_HEIGHT, (height * LISTS_ROOM) / sets.length, (height - SPACE - COUNT_ROOM - LOWEST_BARS) / sets.length));
    return { needed, height, rowHeight, names: fitNames(rowHeight) };
  };
  // The note about shortened names needs room of its own, which can make the rows lower and shorten more names.
  let plan = layOut(0);
  for (let shortened = 0; plan.names.shortened > shortened;) {
    shortened = plan.names.shortened;
    plan = layOut(shortened);
  }
  const barsHeight = plan.height - plan.rowHeight * sets.length - SPACE;
  return listsWidth < columnWidth || barsHeight < COUNT_ROOM + LOWEST_BARS ? null : { ...plan, shown, listsWidth, barsHeight, narrow };
}

type Plan = NonNullable<ReturnType<typeof planParts>>;

/** One bar for each combination, with its number. */
function drawOverlaps(frame: Frame, { shown, barsHeight }: Plan, x: d3.ScaleBand<number>, color: string) {
  const y = d3.scaleLinear().domain([0, shown[0].count]).range([barsHeight, COUNT_ROOM]);
  const { g } = frame;
  g.selectAll(".overlap-bar").data(shown).join("rect").attr("class", "overlap-bar")
    .attr("x", (_, i) => x(i)!).attr("width", x.bandwidth()).attr("y", ({ count }) => y(count)).attr("height", ({ count }) => barsHeight - y(count))
    .attr("fill", color);
  g.selectAll(".overlap-count").data(shown).join("text").attr("class", "overlap-count")
    .attr("x", (_, i) => x(i)! + x.bandwidth() / 2).attr("y", ({ count }) => y(count) - 4).attr("text-anchor", "middle")
    .attr("font-family", BODY_FONT).attr("font-size", TEXT_SIZE).attr("fill", TEXT_COLOR).text(({ count }) => count);
  return y;
}

/** A dot for each list below each bar. The lists of the combination are dark, and a line connects them. */
function drawMembers({ g }: Frame, shown: Overlap[], rows: string[], x: d3.ScaleBand<number>, rowY: (index: number) => number, radius: number) {
  const dots = shown.flatMap(({ sets }, i) => rows.map((name, row) => ({ isMember: sets.includes(name), cx: x(i)! + x.bandwidth() / 2, cy: rowY(row) })));
  const lines = shown.flatMap(({ sets }, i) => {
    const places = sets.map((name) => rowY(rows.indexOf(name)));
    return places.length > 1 ? [{ x: x(i)! + x.bandwidth() / 2, top: Math.min(...places), bottom: Math.max(...places) }] : [];
  });
  g.selectAll(".member-line").data(lines).join("line").attr("class", "member-line")
    .attr("x1", (line) => line.x).attr("x2", (line) => line.x).attr("y1", (line) => line.top).attr("y2", (line) => line.bottom)
    .attr("stroke", TEXT_COLOR).attr("stroke-width", Math.max(1, radius / 2));
  g.selectAll(".dot").data(dots).join("circle").attr("class", ({ isMember }) => (isMember ? "member" : "no-member"))
    .attr("cx", ({ cx }) => cx).attr("cy", ({ cy }) => cy).attr("r", radius).attr("fill", ({ isMember }) => (isMember ? TEXT_COLOR : EMPTY_COLOR));
}

/** The names of the lists on the left, and a bar with the size of each list on the right. */
function drawLists(frame: Frame, sets: Overlaps["sets"], { listsWidth, rowHeight, names }: Plan, rowY: (index: number) => number, color: string, nameColor = TEXT_COLOR) {
  const { g, innerWidth } = frame;
  const text = (selector: string) => g.selectAll(`.${selector}`).data(sets).join("text").attr("class", selector).attr("font-family", BODY_FONT);
  const lineHeight = names.fontSize * NAME_LINE;
  text("set-name").attr("font-size", names.fontSize).attr("fill", nameColor).attr("text-anchor", "end").each(function (_, i) {
    const lines = names.lines[i];
    const first = rowY(i) + names.fontSize * 0.35 - ((lines.length - 1) / 2) * lineHeight;
    d3.select(this).selectAll("tspan").data(lines).join("tspan").attr("x", -NAME_GAP).attr("y", (_line, j) => first + j * lineHeight).text((line) => line);
  });

  const start = listsWidth + SPACE;
  const room = innerWidth - start - textWidth(sets.map(({ size }) => String(size)), names.fontSize) - 4;
  const width = d3.scaleLinear().domain([0, sets[0].size]).range([0, room]);
  g.selectAll(".set-bar").data(sets).join("rect").attr("class", "set-bar")
    .attr("x", start).attr("y", (_, i) => rowY(i) - rowHeight * 0.35).attr("height", rowHeight * 0.7).attr("width", ({ size }) => width(size)).attr("fill", color);
  text("set-size").attr("font-size", names.fontSize).attr("fill", TEXT_COLOR)
    .attr("x", ({ size }) => start + width(size) + 4).attr("y", (_, i) => rowY(i) + names.fontSize * 0.35).text(({ size }) => size);
  g.append("text").attr("class", "size-title").attr("x", start).attr("y", rowY(0) - rowHeight / 2 - 4)
    .attr("font-family", BODY_FONT).attr("font-size", TEXT_SIZE).attr("fill", TEXT_COLOR).text(SIZE_TITLE);
}

/** Why the lists cannot be drawn. The text is empty when they can. */
function findProblem({ sets, overlaps }: Overlaps, { item, set }: { item: string; set: string }): string {
  if (sets.length === 0) return `No row has a name in "${item}" and in "${set}".`;
  if (sets.length === 1) return `An overlap needs at least two lists. "${set}" names only one.`;
  if (sets.length > MOST_SETS) return `Choose another column for the lists: "${set}" names ${sets.length}, and at most ${MOST_SETS} fit below each other.`;
  return overlaps.length === 0 ? `No entry of "${item}" is clearly in a list.` : "";
}

const draw: DrawChart = (svg, props, size) => {
  const { data, config, styles, annotations, journalPreset } = props;
  const [item, set] = ["item", "set"].map((slot) => pickColumn(data, config?.mappings?.[slot], [slot]));
  if (!item || !set) return drawMessage(svg, size, "Choose the columns for the entries, such as genes, and for the lists that they are in.");
  const found = readOverlaps(data, { item, set, member: pickColumn(data, config?.mappings?.member, []) });
  const problem = findProblem(found, { item, set });
  if (problem) return drawMessage(svg, size, problem);

  const plan = planParts(props, found, { item, set }, size);
  if (!plan) return drawMessage(svg, size, `${found.sets.length} lists need a larger panel.`);
  const { shown, listsWidth, rowHeight, barsHeight, height } = plan;
  const frame = createFrame(svg, size, plan.narrow, plan.needed);
  const { g, innerWidth, innerHeight, margin } = frame;
  const x = d3.scaleBand<number>().domain(d3.range(shown.length)).range([0, listsWidth]).paddingInner(0.35).paddingOuter(0.2);
  const rowY = (index: number) => barsHeight + SPACE + (index + 0.5) * rowHeight;
  const color = groupColor(styles)("", 0);

  const y = drawOverlaps(frame, plan, x, color);
  const ticks = d3.axisLeft(y).tickValues(y.ticks(Math.max(2, Math.floor(barsHeight / 28))).filter(Number.isInteger)).tickFormat(writeCount);
  // A long title goes on beside the names of the lists. In a low figure, only the note above the plot names the column.
  const titleRoom = height + margin.bottom - 4;
  const title = textWidth([`Entries of ${item}`], smallestText(journalPreset)) <= titleRoom ? `Entries of ${item}` : "Entries";
  drawYAxis({ ...frame, innerHeight: barsHeight, margin: { ...margin, bottom: titleRoom - barsHeight } }, ticks, title, styles);
  drawMembers(frame, shown, found.sets.map(({ name }) => name), x, rowY, Math.min(rowHeight * 0.32, x.step() * 0.4));
  drawLists(frame, found.sets, plan, rowY, color, styles?.yTickColor);
  // The title stands in the middle below the combinations. A long name of the column could go over the edge of the figure.
  const middle = margin.left + listsWidth / 2;
  const isTitleInside = textWidth([`Combinations of ${set}`], styles?.xAxisFontSize || 12) / 2 <= Math.min(middle, size.width - middle);
  // Only the title of this axis. The names of the lists stand on the left. An axis with numbers has its title 32 below the plot.
  drawXAxis({ ...frame, innerWidth: listsWidth, innerHeight: height + TITLE_BELOW - 32, margin: { ...margin, bottom: 0 } }, d3.axisBottom(x).tickValues([]).tickSize(0), isTitleInside ? `Combinations of ${set}` : "Combinations", styles);
  g.select(".x-axis").remove();
  renderAnnotations(g, annotations, { xScale: x, yScale: y, innerWidth, innerHeight });
  drawTitles(svg, frame, size.width, styles, config);
};

export function UpsetPlot(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
