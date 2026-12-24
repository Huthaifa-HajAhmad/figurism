"use client";

import React, { useContext, useMemo } from "react";
import type { CanvasData, PedigreeNode, CanvasConfig } from "./types";
import { DEFAULT_CANVAS_CONFIG } from "./types";
import { NodeShape } from "./NodeShape";
import { EdgeLine } from "./EdgeLine";
import { SibshipGroup } from "./SibshipGroup";
import { AnnotationLayer, placeNotes, type PlacedNote } from "./AnnotationShape";
import { findFamilies, groupIntoRows, makeRoomForLabels } from "./label-room";
import { getActiveLegendItems, legendSize, PedigreeLegend } from "./PedigreeLegend";
import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";
import { ChartDescription } from "../chart-description";

interface PedigreeCanvasProps {
  canvasData: CanvasData;
  config?: Partial<CanvasConfig>;
  styles?: any;
  title?: string;
  panelLetter?: string;
  showLegend?: boolean;
  showAutoLabels?: boolean;
  autoLabels?: Map<string, string>;
  width?: number;
  height?: number;
  journalPreset?: string;
  svgRef?: React.Ref<SVGSVGElement>;
}

/** Trees wider than a journal page (680 px) are shrunk to fit. Their text grows by this factor to stay readable. */
function computeLabelScale(nodes: PedigreeNode[]): number {
  const xs = nodes.map((node) => node.x);
  return Math.max(1, (Math.max(...xs) - Math.min(...xs)) / 680);
}

export function computeViewBox(
  nodes: PedigreeNode[],
  title?: string,
  legendItemCount = 0,
  notes: PlacedNote[] = []
): { x: number; y: number; w: number; h: number; scaleFactor: number } {
  if (nodes.length === 0) return { x: 0, y: 0, w: 720, h: 480, scaleFactor: 1 };
  const scaleFactor = computeLabelScale(nodes);
  const xs = nodes.map((n) => n.x);
  const ys = nodes.map((n) => n.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const rawW = maxX - minX;
  const rawH = maxY - minY;

  const labelMaxW = Math.max(...nodes.map((n) => (n.label?.length ?? 0) * 7));
  const padX = Math.max(85 * scaleFactor, (labelMaxW + 40) * scaleFactor);
  const padTop = (title ? 95 : 65) * scaleFactor;
  // 80 is the room for the labels of the last generation. The legend comes below them.
  const legendRoom = legendItemCount > 0 ? legendSize(legendItemCount, scaleFactor).height + 18 * scaleFactor : 0;
  const padBottom = 80 * scaleFactor + legendRoom;

  // Notes can reach further than the people. On the left they also need room for the number of the generation,
  // at the top for the title, and at the bottom for the legend.
  const boxMinX = Math.min(minX - padX, ...notes.map((note) => note.x - 46 * scaleFactor));
  const boxMinY = Math.min(minY - padTop, ...notes.map((note) => note.y - (title ? 44 : 8) * scaleFactor));
  const right = Math.max(minX - padX + Math.max(rawW + padX * 2, 500 * scaleFactor), ...notes.map((note) => note.x + note.width + 8 * scaleFactor));
  const bottom = Math.max(
    minY - padTop + Math.max(rawH + padTop + padBottom, 320 * scaleFactor),
    ...notes.map((note) => note.y + note.height + 8 * scaleFactor + legendRoom)
  );

  return { x: boxMinX, y: boxMinY, w: right - boxMinX, h: bottom - boxMinY, scaleFactor };
}

export const PedigreeCanvas = React.forwardRef<SVGSVGElement, PedigreeCanvasProps>(function PedigreeCanvas(
  {
    canvasData,
    config,
    styles,
    title,
    panelLetter,
    showLegend = true,
    showAutoLabels = false,
    autoLabels,
    width,
    height,
    journalPreset,
  },
  ref
) {
  const { width: resolvedW, height: resolvedH } = resolveChartDimensions(
    journalPreset,
    width,
    height,
    720,
    480
  );
  const mergedConfig = useMemo<CanvasConfig>(() => ({
    ...DEFAULT_CANVAS_CONFIG,
    ...canvasData.settings?.config,
    ...config,
    nodeSize: styles?.symbolSize || config?.nodeSize || DEFAULT_CANVAS_CONFIG.nodeSize,
    edgeWidthNormal: styles?.lineWidth || config?.edgeWidthNormal || DEFAULT_CANVAS_CONFIG.edgeWidthNormal,
    nodeStrokeColor: styles?.colors?.[0] || config?.nodeStrokeColor || DEFAULT_CANVAS_CONFIG.nodeStrokeColor,
    edgeColor: styles?.colors?.[0] || config?.edgeColor || DEFAULT_CANVAS_CONFIG.edgeColor,
    labelScale: computeLabelScale(canvasData.nodes),
  }), [canvasData.settings?.config, canvasData.nodes, config, styles]);

  const effectiveTitle = title || styles?.title;

  const nodes = useMemo(
    () => makeRoomForLabels(canvasData, mergedConfig, showAutoLabels, autoLabels),
    [canvasData, mergedConfig, showAutoLabels, autoLabels]
  );
  const legendItems = showLegend && styles?.showLegend !== false ? getActiveLegendItems(canvasData) : [];
  const notes = useMemo(() => placeNotes(canvasData.annotations ?? [], nodes, mergedConfig), [canvasData.annotations, nodes, mergedConfig]);
  const { x, y, w, h, scaleFactor } = computeViewBox(nodes, effectiveTitle, legendItems.length, notes);
  const legend = legendItems.length > 0 ? legendSize(legendItems.length, scaleFactor) : null;
  const generationRows = groupIntoRows(nodes);

  const romanNumerals = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

  // Sibling families for SibshipLayer
  const sibshipFamilies = useMemo(() => {
    return findFamilies(canvasData.edges).map(({ parentIds, childIds }) => {
      const key = [...parentIds].sort().join("|");
      const coupleEdge = canvasData.edges.find(
        (e) =>
          (e.type === "couple" || e.type === "consanguinity" || e.type === "divorced" || e.type === "separated") &&
          parentIds.includes(e.sourceId) &&
          parentIds.includes(e.targetId)
      );
      return {
        key: `family-${key}`,
        parentIds,
        childIds,
        edgeType: (coupleEdge?.type as any) ?? "couple",
      };
    });
  }, [canvasData.edges]);

  const description = useContext(ChartDescription);
  const minNodeX = Math.min(...nodes.map((n) => n.x));

  return (
    <svg
      ref={ref}
      data-figure="true"
      role="img"
      aria-label={description?.description}
      width={resolvedW}
      height={resolvedH}
      viewBox={`${x} ${y} ${w} ${h}`}
      className="bg-white border border-gray-200/80 shadow-xs rounded-lg"
      style={{
        width: resolvedW,
        height: resolvedH,
        maxWidth: "100%",
        backgroundColor: "#FFFFFF",
      }}
    >
      <defs>
        {/* Shading Pattern Overlays */}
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

      {/* Background */}
      <rect x={x} y={y} width={w} height={h} fill="#FFFFFF" />

      {/* Generation Roman Numerals on Left Margin */}
      <g className="generation-labels">
        {generationRows.map((rowNodes, idx) => {
          const genLabel = romanNumerals[idx] || `G${idx + 1}`;
          const labelX = Math.min(minNodeX - 52 * scaleFactor, x + 28 * scaleFactor);
          const avgY = rowNodes.reduce((sum, n) => sum + n.y, 0) / rowNodes.length;

          return (
            <text
              key={`gen-${idx}`}
              x={labelX}
              y={avgY + 5 * scaleFactor}
              textAnchor="middle"
              fontFamily="DM Serif Display, Georgia, serif"
              fontSize={14 * scaleFactor}
              fontWeight="bold"
              fill="#6B7280"
              style={{ userSelect: "none" }}
            >
              {genLabel}
            </text>
          );
        })}
      </g>

      {/* Couple / Consanguinity / Divorce Lines */}
      <g className="pedigree-relationship-edges">
        {canvasData.edges
          .filter((e) => e.type !== "parent-child")
          .map((edge) => (
            <EdgeLine
              key={edge.id}
              edge={edge}
              nodes={nodes}
              config={mergedConfig}
              annotations={canvasData.annotations}
              edges={canvasData.edges}
              showAutoLabels={showAutoLabels}
              autoLabels={autoLabels}
            />
          ))}
      </g>

      {/* Sibship Descent Bars & Twins */}
      <g className="pedigree-sibship-layer">
        {sibshipFamilies.map((fam) => (
          <SibshipGroup
            key={fam.key}
            parentIds={fam.parentIds}
            childIds={fam.childIds}
            nodes={nodes}
            edges={canvasData.edges}
            edgeType={fam.edgeType}
            annotations={canvasData.annotations}
            showAutoLabels={showAutoLabels}
            autoLabels={autoLabels}
            config={mergedConfig}
          />
        ))}
      </g>

      {/* Individual Nodes */}
      <g className="pedigree-nodes">
        {nodes.map((node) => (
          <NodeShape
            key={node.id}
            node={node}
            config={mergedConfig}
            autoLabel={showAutoLabels ? autoLabels?.get(node.id) : undefined}
            scaleFactor={scaleFactor}
            isSingleParent={sibshipFamilies.some((fam) => fam.parentIds.length === 1 && fam.parentIds[0] === node.id)}
          />
        ))}
      </g>

      {/* Annotations Layer */}
      {notes.length > 0 && <AnnotationLayer notes={notes} config={mergedConfig} />}

      {legend && (
        <PedigreeLegend
          items={legendItems}
          size={legend}
          x={x + w - legend.width - 24 * scaleFactor}
          y={y + h - legend.height - 18 * scaleFactor}
          scaleFactor={scaleFactor}
          stroke={mergedConfig.nodeStrokeColor || "#111827"}
        />
      )}

      {/* Manuscript Panel Letter (Top Left) */}
      {panelLetter && (
        <text
          x={x + 22 * scaleFactor}
          y={y + 36 * scaleFactor}
          fontFamily="DM Serif Display, Georgia, serif"
          fontSize={(styles?.panelLetterFontSize || 20) * scaleFactor}
          fontWeight="bold"
          fill="#111827"
        >
          {panelLetter}
        </text>
      )}

      {/* Figure Title */}
      {effectiveTitle && (
        <text
          x={x + w / 2}
          y={y + 36 * scaleFactor}
          textAnchor="middle"
          fontFamily="DM Serif Display, Georgia, serif"
          fontSize={(styles?.titleFontSize || 17) * scaleFactor}
          fontWeight="bold"
          fill={styles?.titleColor || "#111827"}
        >
          {effectiveTitle}
        </text>
      )}
    </svg>
  );
});
