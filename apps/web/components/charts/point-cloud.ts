import * as d3 from "d3";
import { describeLimits, describeUnusableRows } from "@/lib/charts/left-out";
import { readMeasurement } from "@/lib/charts/limits";
import { orderNames } from "@/lib/charts/name-order";
import { describeOutside, includeCutoff, planAxis, type ValueScale } from "@/lib/charts/value-axis";
import { readLabel, type Row } from "@/lib/charts/values";
import type { EditorStyles } from "@/lib/figures/types";
import { renderAnnotations } from "./annotations/AnnotationRenderer";
import {
  createFrame, drawGrid, drawMessage, drawTitles, drawUserLimits, drawXAxis, drawYAxis, groupColor, QUIET_COLOR, type Frame,
} from "./chart-frame";
import { drawLegend } from "./chart-legend";
import { connectMarks } from "./row-marks";
import type { ChartProps } from "./renderers/BarChart";
import type { ChartSvg } from "./useChart";

/** One point for each row, at two numbers of the table. Scatter plots and PCA plots share it. */
interface PointCloud {
  x: string;
  y: string;
  /** The column with the groups, which have the colours. */
  group?: string;
  /** The column with the names that a pin can point to. */
  label?: string;
  /** The titles of the axes, if they are not the names of the columns. */
  titles?: { x: string; y: string };
  /** Notes of the chart type, after the shared ones. */
  notes?: string[];
  /** Adds the marks of the chart type. "points" are the rows that the figure shows. */
  decorate?: (frame: Frame, points: Row[], scales: { x: ValueScale; y: ValueScale }) => void;
}

/**
 * The colour of each point and the legend. A point without a group is grey when others have one, and a note says so.
 * Points outside the axes keep their group in the legend, so that a zoom does not change the colours. */
function colorPoints(points: Row[], shown: Row[], column: string | undefined, styles?: EditorStyles) {
  const groupOf = (row: Row) => (column && readLabel(row[column])) || "";
  const groups = orderNames([...new Set(points.map(groupOf))].filter(Boolean), styles?.nameOrder?.color);
  const colorOf = groupColor(styles);
  const color = new Map(groups.map((label, i) => [label, colorOf(label, i)]));
  const unnamed = groups.length > 0 ? shown.filter((row) => !groupOf(row)).length : 0;
  return {
    color: (row: Row) => color.get(groupOf(row)) ?? (groups.length > 0 ? QUIET_COLOR : colorOf("", 0)),
    legend: styles?.groupColors ? [] : groups.map((label) => ({ label, color: color.get(label)! })),
    note: unnamed > 0 ? `${unnamed === 1 ? "1 point" : `${unnamed} points`} without a name in "${column}" ${unnamed === 1 ? "is" : "are"} grey` : "",
  };
}

export function drawPointCloud(svg: ChartSvg, { data, config, styles, annotations }: ChartProps, size: { width: number; height: number }, cloud: PointCloud) {
  const { x: xKey, y: yKey, titles = { x: xKey, y: yKey } } = cloud;
  // The original row stays in the point, so that a pinned label can find it by any column.
  const rows = data.filter((row) => readMeasurement(row[xKey]) && readMeasurement(row[yKey]));
  const points = rows.map((row) => ({ ...row, [xKey]: readMeasurement(row[xKey])!.value, [yKey]: readMeasurement(row[yKey])!.value }));
  if (points.length === 0) return drawMessage(svg, size, "Choose two columns with numbers.");

  const [xValues, yValues] = [xKey, yKey].map((column) => points.map((point) => point[column] as number));
  const xAxis = planAxis("x", styles, { column: xKey, values: xValues, domain: includeCutoff("x", xValues, styles) });
  const yAxis = planAxis("y", styles, { column: yKey, values: yValues, domain: includeCutoff("y", yValues, styles) });
  const problem = xAxis.problem ?? yAxis.problem;
  if (problem) return drawMessage(svg, size, problem);
  const isShown = (point: (typeof points)[number]) => !xAxis.isOutside(point[xKey]) && !yAxis.isOutside(point[yKey]);
  const shown = points.filter(isShown);

  const { color, legend, note } = colorPoints(points, shown, cloud.group, styles);
  const frame = createFrame(svg, size, styles, {
    legend,
    notes: [
      describeUnusableRows(data.length - rows.length, [xKey, yKey]),
      describeLimits(rows, [xKey, yKey], "drawn"),
      describeOutside(xValues.filter(xAxis.isOutside).length, "x"),
      describeOutside(yValues.filter(yAxis.isOutside).length, "y"),
      note,
      ...(cloud.notes ?? []),
    ],
  });
  const { g, innerWidth, innerHeight } = frame;
  const x = xAxis.createScale([0, innerWidth]);
  const y = yAxis.createScale([innerHeight, 0]);

  drawGrid(frame, y, styles, config);
  drawXAxis(frame, d3.axisBottom(x), titles.x, styles);
  drawYAxis(frame, d3.axisLeft(y), titles.y, styles);
  const marks = g.selectAll("circle.point")
    .data(shown)
    .join("circle")
    .attr("class", "point")
    .attr("cx", (point) => x(point[xKey]))
    .attr("cy", (point) => y(point[yKey]))
    .attr("r", styles?.pointRadius ?? 4)
    .attr("fill", color)
    .attr("opacity", styles?.pointOpacity ?? 0.8);
  connectMarks(marks, rows.filter((_, i) => isShown(points[i])));

  drawUserLimits(frame, styles, { x, y });
  drawLegend(frame, styles);
  cloud.decorate?.(frame, shown, { x, y });
  renderAnnotations(g, annotations, { xScale: x, yScale: y, innerWidth, innerHeight, data: shown, xKey, yKey, labelKey: cloud.label });
  drawTitles(svg, frame, size.width, styles, config);
}
