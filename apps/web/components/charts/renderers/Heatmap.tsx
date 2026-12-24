"use client";

import React from "react";
import * as d3 from "d3";
import { describeUnusableRows, describeUnusedValues } from "@/lib/charts/left-out";
import { clusterMatrix, readMatrix, type Matrix } from "@/lib/charts/matrix";
import { pickColumn } from "@/lib/charts/values";
import type { EditorStyles } from "@/lib/figures/types";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import { createFrame, drawMessage, drawTitles, drawXAxis, drawYAxis, xAxisHeight, type Frame } from "../chart-frame";
import { textWidth } from "../chart-notes";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";
import { createColorScale, drawColorLegend, drawTree, MISSING_COLOR } from "./heatmap-marks";

const TREE_SIZE = 40;
/** Names on rows or columns that are closer together than this cover each other. */
const SMALLEST_STEP = 8.6;
const NAME_SIZE = 11;

type Bands = d3.ScaleBand<string>;

function drawCells({ g }: Frame, { rows, cols, values }: Matrix, x: Bands, y: Bands, color: (value: number) => string) {
  const cells = rows.flatMap((row, i) => cols.map((col, j) => ({ row, col, value: values[i][j] })));
  g.selectAll(".cell, .missing-cell")
    .data(cells)
    .join("rect")
    .attr("class", (cell) => (cell.value === null ? "missing-cell" : "cell"))
    .attr("x", (cell) => x(cell.col)!)
    .attr("y", (cell) => y(cell.row)!)
    .attr("rx", Math.min(3, x.bandwidth() / 4, y.bandwidth() / 4))
    .attr("width", x.bandwidth())
    .attr("height", y.bandwidth())
    .attr("fill", (cell) => (cell.value === null ? MISSING_COLOR : color(cell.value)));
}

/** Draws the names of the rows and columns. Names that would cover each other are replaced by their number. */
function drawNames(frame: Frame, x: Bands, y: Bands, titles: { row: string; col: string }, styles?: EditorStyles) {
  const axis = (scale: Bands, create: (scale: Bands) => d3.Axis<string>, title: string) => {
    const isHidden = scale.step() < SMALLEST_STEP;
    const names = scale.domain();
    return {
      axis: create(scale).tickSize(0).tickValues(isHidden ? [] : names),
      title: isHidden ? `${title} (${names.length})` : title,
      /** The size that the user wants, unless the names would then cover each other. */
      fontSize: (wanted = NAME_SIZE) => Math.min(wanted, scale.step()),
    };
  };
  const across = axis(x, d3.axisBottom, titles.col);
  const down = axis(y, d3.axisLeft, titles.row);
  drawXAxis(frame, across.axis, across.title, { ...styles, xTickFontSize: across.fontSize(styles?.xTickFontSize) }, -45);
  drawYAxis(frame, down.axis, down.title, { ...styles, yTickFontSize: down.fontSize(styles?.yTickFontSize) });
}

const draw: DrawChart = (svg, { data, config, styles, annotations }, size) => {
  const mappings = config?.mappings;
  const rowKey = pickColumn(data, mappings?.row, ["row", "gene"]);
  const colKey = pickColumn(data, mappings?.col, ["col", "sample"]);
  const valueKey = pickColumn(data, mappings?.value, ["value"]);
  if (!rowKey || !colKey || !valueKey) return drawMessage(svg, size, "Choose the columns for rows, columns and values.");

  const matrix = clusterMatrix(readMatrix(data, { row: rowKey, col: colKey, value: valueKey }), styles);
  const { rows, cols, rowTree, colTree } = matrix;
  const numbers = matrix.values.flat().filter((value) => value !== null);
  if (numbers.length === 0) return drawMessage(svg, size, `Choose another value column: "${valueKey}" has no numbers.`);

  const [unnamed, , limits] = describeUnusedValues(data, { values: [valueKey], names: [rowKey, colKey] }, "a row or column name");
  const rowTreeWidth = rowTree ? TREE_SIZE : 0;
  const colTreeHeight = colTree ? TREE_SIZE : 0;
  const frame = createFrame(svg, size, styles, {
    top: (styles?.marginTop ?? 45) + colTreeHeight,
    left: textWidth(rows, styles?.yTickFontSize ?? NAME_SIZE) + 32,
    right: 80 + rowTreeWidth,
    bottom: xAxisHeight(cols, -45, styles?.xTickFontSize ?? NAME_SIZE),
    // An empty cell is grey, which the legend explains. Only the other missing values need a note.
    notes: [matrix.note, unnamed, describeUnusableRows(matrix.hiddenGaps, [valueKey]), limits],
  });
  const { g, innerWidth, innerHeight } = frame;
  const x = d3.scaleBand().domain(cols).range([0, innerWidth]).padding(0.05);
  const y = d3.scaleBand().domain(rows).range([0, innerHeight]).padding(0.05);
  const scale = createColorScale(numbers, styles);

  drawNames(frame, x, y, { row: rowKey, col: colKey }, styles);
  drawCells(frame, matrix, x, y, scale.color);
  // Rows and columns without values stand after the grouped ones, and the tree does not reach them.
  const [treeWidth, treeHeight] = [x.step() * (colTree?.leaves.length ?? 0), y.step() * (rowTree?.leaves.length ?? 0)];
  drawTree(g, "column-tree", colTree, (along, away) => [along * treeWidth, -2 - away * (TREE_SIZE - 6)]);
  drawTree(g, "row-tree", rowTree, (along, away) => [innerWidth + 2 + away * (TREE_SIZE - 6), along * treeHeight]);
  const hasMissing = numbers.length < rows.length * cols.length;
  drawColorLegend(frame, scale, innerWidth + rowTreeWidth + 18, matrix.isAveraged ? `Mean ${valueKey}` : valueKey, hasMissing);
  renderAnnotations(g, annotations, { xScale: x, yScale: y, innerWidth, innerHeight });
  drawTitles(svg, frame, size.width, styles, config);
};

export function Heatmap(props: ChartProps) {
  const svgRef = useChart(props, draw, { width: 650, height: 450 });
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
