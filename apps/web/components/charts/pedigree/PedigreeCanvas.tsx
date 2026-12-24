"use client";

import React, { useContext, useMemo } from "react";
import { TITLE_FONT } from "@/lib/charts/fonts";
import { toUnits } from "@/lib/charts/print-scale";
import type { EditorStyles, FigureAnnotation } from "@/lib/figures/types";
import { ChartDescription } from "../chart-description";
import { EdgeLine } from "./EdgeLine";
import { drawFamily } from "./family-path";
import { FigureTexts } from "./FigureTexts";
import { fitTree, type FittedTree } from "./fit-tree";
import { NodeShape } from "./NodeShape";
import { NoteLayer } from "./NoteLayer";
import { legendItems, PedigreeLegend } from "./PedigreeLegend";
import { groupIntoRows } from "./rows";
import { isCouple, type Tree } from "./tree-geometry";
import { DEFAULT_CANVAS_CONFIG, type CanvasConfig, type CanvasData } from "./types";

interface PedigreeCanvasProps {
  canvasData: CanvasData;
  styles: EditorStyles;
  annotations?: FigureAnnotation[];
  journalPreset?: string;
  width: number;
  height: number;
}

const ROMAN_NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

/** The settings of the user come before those of the file. */
function readConfig(canvasData: CanvasData, styles: EditorStyles): CanvasConfig {
  const config = { ...DEFAULT_CANVAS_CONFIG, ...canvasData.settings?.config };
  const color = styles.colors?.[0] || DEFAULT_CANVAS_CONFIG.nodeStrokeColor;
  return {
    ...config,
    nodeSize: styles.symbolSize || DEFAULT_CANVAS_CONFIG.nodeSize,
    edgeWidthNormal: styles.lineWidth || DEFAULT_CANVAS_CONFIG.edgeWidthNormal,
    nodeStrokeColor: color,
    edgeColor: color,
    showGenotypes: styles.showGenotypes ?? config.showGenotypes,
    // fitTree finds the size of the labels.
    labelScale: 1,
  };
}

/** The ways to fill a symbol besides one colour. */
function ShadingPatterns() {
  return (
    <defs>
      <pattern id="shading-striped" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
        <line x1="0" y1="0" x2="0" y2="6" stroke="#111827" strokeWidth="1.8" />
      </pattern>
      <pattern id="shading-cross-hatched" width="6" height="6" patternUnits="userSpaceOnUse">
        <path d="M 0 0 L 6 6 M 6 0 L 0 6" stroke="#111827" strokeWidth="1.2" />
      </pattern>
      <pattern id="shading-dots" width="6" height="6" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="1.5" fill="#111827" />
      </pattern>
    </defs>
  );
}

/** Roman numbers to the left of the tree, one for each generation. */
function GenerationLabels({ tree, left }: { tree: Tree; left: number }) {
  const { labelScale } = tree.config;
  return (
    <g className="generation-labels">
      {groupIntoRows(tree.nodes).map((row, index) => (
        <text
          key={index}
          x={left + 14 * labelScale}
          y={row.reduce((sum, { y }) => sum + y, 0) / row.length + 5 * labelScale}
          textAnchor="middle"
          fontFamily={TITLE_FONT}
          fontSize={12 * labelScale}
          fontWeight="bold"
          fill="#6B7280"
        >
          {ROMAN_NUMERALS[index] ?? `G${index + 1}`}
        </text>
      ))}
    </g>
  );
}

function TreeDrawing({ fitted: { tree, notes, box, scale, x, y } }: { fitted: FittedTree }) {
  const { config, families, loops } = tree;
  // These lines start below the symbol of a person: to the children of a single parent, and to a partner who stands further away.
  const hasLineBelow = new Set([
    ...families.filter(({ parents }) => parents.length === 1).map(({ parents }) => parents[0].id),
    ...loops.flatMap(({ left, right }) => [left.id, right.id]),
  ]);
  return (
    <g className="pedigree-tree" transform={`translate(${x}, ${y}) scale(${scale})`}>
      <GenerationLabels tree={tree} left={box.left} />
      <g className="pedigree-relationship-edges">
        {tree.edges.filter(isCouple).map((edge) => <EdgeLine key={edge.id} edge={edge} tree={tree} />)}
      </g>
      <g className="pedigree-sibship-layer" fill="none" stroke={config.edgeColor} strokeWidth={config.edgeWidthNormal} strokeLinecap="square">
        {families.map((family) => <path key={family.key} d={drawFamily(tree, family)} />)}
      </g>
      <g className="pedigree-nodes">
        {tree.nodes.map((node) => <NodeShape key={node.id} node={node} config={config} hasLineBelow={hasLineBelow.has(node.id)} />)}
      </g>
      <NoteLayer notes={notes} config={config} />
    </g>
  );
}

export function PedigreeCanvas({ canvasData, styles, annotations, journalPreset, width, height }: PedigreeCanvasProps) {
  const description = useContext(ChartDescription);
  const units = toUnits({ width, height }, journalPreset);
  const fitted = useMemo(() => {
    const { nodes, edges, annotations: notes = [] } = canvasData;
    const config = readConfig(canvasData, styles);
    const legend = styles.showLegend === false ? [] : legendItems({ nodes, edges }, config.nodeStrokeColor);
    return fitTree({ nodes, edges, annotations: notes, config }, toUnits({ width, height }, journalPreset), styles, legend, journalPreset);
  }, [canvasData, styles, journalPreset, width, height]);
  const { margin, legend } = fitted.frame;

  return (
    <svg
      data-figure="true"
      role="img"
      aria-label={[description?.description, styles.dataNote && `${styles.dataNote}.`].filter(Boolean).join(" ") || undefined}
      width={width}
      height={height}
      viewBox={`0 0 ${units.width} ${units.height}`}
      className="bg-white border border-gray-200/80 shadow-xs rounded-lg"
      style={{ width, height, maxWidth: "100%", backgroundColor: "#FFFFFF" }}
    >
      <ShadingPatterns />
      <rect {...units} fill="#FFFFFF" />
      <TreeDrawing fitted={fitted} />
      <g transform={`translate(${margin.left}, ${margin.top})`}>
        <PedigreeLegend places={legend} styles={styles} />
      </g>
      <FigureTexts frame={fitted.frame} width={units.width} styles={styles} annotations={annotations} />
    </svg>
  );
}
