"use client";

import React from "react";
import { describeAxis } from "@/lib/charts/explained-variance";
import { pickColumn, readLabel, type Row } from "@/lib/charts/values";
import { drawMessage } from "../chart-frame";
import { drawPointCloud } from "../point-cloud";
import { drawPointNames } from "../point-names";
import { SvgCanvas } from "../SvgCanvas";
import { useChart, type DrawChart } from "../useChart";
import type { ChartProps } from "./BarChart";

/** Nobody can read more names than this between the points. */
const MOST_NAMES = 50;

/** Why the names that the user asked for are missing. */
function findNameProblem(data: Row[], column: string | undefined): string {
  if (!column) return "No names: choose a column for the sample name";
  return data.length > MOST_NAMES ? `No names: there are more than ${MOST_NAMES} points` : "";
}

/** Draws the coordinates of a PCA, UMAP or t-SNE that another program calculated. */
const draw: DrawChart = (svg, props, size) => {
  const { data, config, styles, annotations } = props;
  const [x, y, group, label, xVariance, yVariance] = ["dim1", "dim2", "color", "label", "dim1Variance", "dim2Variance"]
    .map((slot) => pickColumn(data, config?.mappings?.[slot], []));
  if (!x || !y) return drawMessage(svg, size, "Choose the two columns with the coordinates, such as PC1 and PC2.");

  const [xAxis, yAxis] = [describeAxis(x, data, xVariance), describeAxis(y, data, yVariance)];
  const nameProblem = styles?.showNames ? findNameProblem(data, label) : "";
  const pinned = new Set(annotations?.map((annotation) => annotation.type === "callout" && annotation.featureId));

  drawPointCloud(svg, props, size, {
    x, y, group, label,
    titles: { x: xAxis.title, y: yAxis.title },
    notes: [xAxis.note, yAxis.note, nameProblem],
    decorate: (frame, points, scales) => {
      if (!styles?.showNames || !label || nameProblem) return;
      const named = points.flatMap((point) => {
        const name = readLabel(point[label]);
        return name === null || pinned.has(name) ? [] : [{ label: name, x: scales.x(point[x] as number), y: scales.y(point[y] as number) }];
      });
      drawPointNames(frame, named, styles);
    },
  });
};

export function EmbeddingPlot(props: ChartProps) {
  const svgRef = useChart(props, draw);
  return <SvgCanvas ref={svgRef} width={props.width} height={props.height} journalPreset={props.journalPreset} />;
}
