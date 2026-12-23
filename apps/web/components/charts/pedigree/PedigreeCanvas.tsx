"use client";

import React, { useMemo } from "react";
import type { CanvasData, PedigreeNode, CanvasConfig } from "./types";
import { DEFAULT_CANVAS_CONFIG, NODE_SIZE } from "./types";
import { NodeShape } from "./NodeShape";
import { EdgeLine } from "./EdgeLine";
import { SibshipGroup, computeFamilyChildYOffset } from "./SibshipGroup";
import { AnnotationLayer } from "./AnnotationShape";
import { groupFamiliesByParents } from "./layout-shared";
import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";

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

export function computeViewBox(
  nodes: PedigreeNode[],
  title?: string
): { x: number; y: number; w: number; h: number; scaleFactor: number } {
  if (nodes.length === 0) return { x: 0, y: 0, w: 720, h: 480, scaleFactor: 1 };
  const xs = nodes.map((n) => n.x);
  const ys = nodes.map((n) => n.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const rawW = maxX - minX;
  const rawH = maxY - minY;

  // Scale factor normalized to standard double-column journal width (680px)
  const scaleFactor = Math.max(1, rawW / 680);

  const labelMaxW = Math.max(...nodes.map((n) => (n.label?.length ?? 0) * 7));
  const padX = Math.max(85 * scaleFactor, (labelMaxW + 40) * scaleFactor);
  const padTop = (title ? 95 : 65) * scaleFactor;
  const padBottom = 80 * scaleFactor;

  const boxMinX = minX - padX;
  const boxMinY = minY - padTop;
  const boxW = Math.max(rawW + padX * 2, 500 * scaleFactor);
  const boxH = Math.max(rawH + padTop + padBottom, 320 * scaleFactor);

  return { x: boxMinX, y: boxMinY, w: boxW, h: boxH, scaleFactor };
}

interface LegendItem {
  key: string;
  label: string;
  renderIcon: (s: number, stroke: string) => React.ReactNode;
}

function getActiveLegendItems(canvasData: CanvasData, stroke: string): LegendItem[] {
  const items: LegendItem[] = [];

  // 1. Male & Female
  items.push({
    key: "male",
    label: "Male",
    renderIcon: (s, strk) => (
      <rect x={-s / 2} y={-s / 2} width={s} height={s} fill="#FFFFFF" stroke={strk} strokeWidth={1.5} rx={0.5} />
    ),
  });

  items.push({
    key: "female",
    label: "Female",
    renderIcon: (s, strk) => (
      <circle cx={0} cy={0} r={s / 2} fill="#FFFFFF" stroke={strk} strokeWidth={1.5} />
    ),
  });

  // 2. Affected
  const hasAffected = canvasData.nodes.some((n) => n.affected);
  if (hasAffected) {
    items.push({
      key: "affected",
      label: "Affected",
      renderIcon: (s, strk) => (
        <rect x={-s / 2} y={-s / 2} width={s} height={s} fill={strk} stroke={strk} strokeWidth={1.5} rx={0.5} />
      ),
    });
  }

  // 3. Carrier
  const hasCarrier = canvasData.nodes.some((n) => n.carrier);
  if (hasCarrier) {
    items.push({
      key: "carrier",
      label: "Carrier",
      renderIcon: (s, strk) => (
        <>
          <circle cx={0} cy={0} r={s / 2} fill="#FFFFFF" stroke={strk} strokeWidth={1.5} />
          <circle cx={0} cy={0} r={s * 0.28} fill={strk} />
        </>
      ),
    });
  }

  // 4. Deceased
  const hasDeceased = canvasData.nodes.some((n) => n.deceased && !n.stillbirth);
  if (hasDeceased) {
    items.push({
      key: "deceased",
      label: "Deceased",
      renderIcon: (s, strk) => (
        <>
          <rect x={-s / 2} y={-s / 2} width={s} height={s} fill="#FFFFFF" stroke={strk} strokeWidth={1.5} rx={0.5} />
          <line x1={-s / 2 - 2} y1={s / 2 + 2} x2={s / 2 + 2} y2={-s / 2 - 2} stroke={strk} strokeWidth={1.5} />
        </>
      ),
    });
  }

  // 5. Proband
  const hasProband = canvasData.nodes.some((n) => n.proband);
  if (hasProband) {
    items.push({
      key: "proband",
      label: "Proband",
      renderIcon: (s, strk) => (
        <g>
          <line x1={-s * 0.7} y1={s * 0.7} x2={0} y2={0} stroke={strk} strokeWidth={1.8} strokeLinecap="round" />
          <polygon points={`0,0 ${-2},${5} ${-5},${2}`} fill={strk} />
          <text x={-s * 0.9} y={s * 0.9} textAnchor="middle" fontSize={s * 0.75} fontWeight="bold" fill={strk} fontFamily="Inter, sans-serif">
            P
          </text>
        </g>
      ),
    });
  }

  // 6. Consanguinity
  const hasConsang = canvasData.edges.some((e) => e.type === "consanguinity");
  if (hasConsang) {
    items.push({
      key: "consanguinity",
      label: "Consanguineous",
      renderIcon: (s, strk) => (
        <g>
          <line x1={-s * 0.75} y1={-2.2} x2={s * 0.75} y2={-2.2} stroke={strk} strokeWidth={1.4} />
          <line x1={-s * 0.75} y1={2.2} x2={s * 0.75} y2={2.2} stroke={strk} strokeWidth={1.4} />
        </g>
      ),
    });
  }

  // 7. Stillbirth
  const hasStillbirth = canvasData.nodes.some((n) => n.stillbirth || n.type === "sab");
  if (hasStillbirth) {
    items.push({
      key: "stillbirth",
      label: "Stillbirth",
      renderIcon: (s, strk) => (
        <>
          <rect x={-s / 2} y={-s / 2} width={s} height={s} fill="#FFFFFF" stroke={strk} strokeWidth={1.2} />
          <line x1={-s / 2 - 1} y1={s / 2 + 1} x2={s / 2 + 1} y2={-s / 2 - 1} stroke={strk} strokeWidth={1} />
          <text x={s / 2 + 2} y={s / 2} fontSize={s * 0.65} fontWeight="bold" fill={strk} fontFamily="Inter, sans-serif">
            SB
          </text>
        </>
      ),
    });
  }

  return items;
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
  const mergedConfig: CanvasConfig = {
    ...DEFAULT_CANVAS_CONFIG,
    ...canvasData.settings?.config,
    ...config,
    nodeSize: styles?.symbolSize || config?.nodeSize || DEFAULT_CANVAS_CONFIG.nodeSize,
    edgeWidthNormal: styles?.lineWidth || config?.edgeWidthNormal || DEFAULT_CANVAS_CONFIG.edgeWidthNormal,
    nodeStrokeColor: styles?.colors?.[0] || config?.nodeStrokeColor || DEFAULT_CANVAS_CONFIG.nodeStrokeColor,
    edgeColor: styles?.colors?.[0] || config?.edgeColor || DEFAULT_CANVAS_CONFIG.edgeColor,
  };

  const effectiveTitle = title || styles?.title;

  const { x, y, w, h, scaleFactor } = useMemo(
    () => computeViewBox(canvasData.nodes, effectiveTitle),
    [canvasData.nodes, effectiveTitle]
  );

  // Group nodes by Y to compute Generation Roman numerals (I, II, III, ...)
  const generationRows = useMemo(() => {
    const rowMap = new Map<number, PedigreeNode[]>();
    canvasData.nodes.forEach((node) => {
      const rowY = Math.round(node.y / 40) * 40;
      if (!rowMap.has(rowY)) rowMap.set(rowY, []);
      rowMap.get(rowY)!.push(node);
    });
    return Array.from(rowMap.entries()).sort((a, b) => a[0] - b[0]);
  }, [canvasData.nodes]);

  const romanNumerals = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

  // Compute family child Y offsets to prevent overlap with labels/annotations
  const familyOffsets = useMemo(() => {
    const offsets = new Map<string, number>();
    const pcEdges = canvasData.edges.filter((e) => e.type === "parent-child");
    const childParents = new Map<string, string[]>();
    for (const e of pcEdges) {
      if (!childParents.has(e.targetId)) childParents.set(e.targetId, []);
      childParents.get(e.targetId)!.push(e.sourceId);
    }
    const familyList = groupFamiliesByParents(childParents);
    const nodeMap = new Map(canvasData.nodes.map((n) => [n.id, n]));

    const sortedFamilies = familyList.sort((a, b) => {
      const aParent = a.parentIds[0] ? nodeMap.get(a.parentIds[0]) : null;
      const bParent = b.parentIds[0] ? nodeMap.get(b.parentIds[0]) : null;
      return (aParent?.y ?? 0) - (bParent?.y ?? 0);
    });

    for (const fam of sortedFamilies) {
      const familyMap = computeFamilyChildYOffset(
        fam.parentIds,
        fam.childIds,
        canvasData.nodes,
        canvasData.annotations || [],
        mergedConfig.nodeSize,
        showAutoLabels,
        autoLabels,
        offsets,
        canvasData.edges,
        mergedConfig
      );
      for (const [nid, delta] of familyMap) offsets.set(nid, delta);
    }

    return offsets;
  }, [canvasData.nodes, canvasData.edges, canvasData.annotations, showAutoLabels, autoLabels, mergedConfig]);

  // Sibling families for SibshipLayer
  const sibshipFamilies = useMemo(() => {
    const pcEdges = canvasData.edges.filter((e) => e.type === "parent-child");
    const childParents = new Map<string, string[]>();
    for (const e of pcEdges) {
      if (!childParents.has(e.targetId)) childParents.set(e.targetId, []);
      childParents.get(e.targetId)!.push(e.sourceId);
    }
    const familyList = groupFamiliesByParents(childParents);
    return familyList.map(({ parentIds, childIds }) => {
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

  const minNodeX = useMemo(() => {
    if (canvasData.nodes.length === 0) return 0;
    return Math.min(...canvasData.nodes.map((n) => n.x));
  }, [canvasData.nodes]);

  return (
    <svg
      ref={ref}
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
        {generationRows.map(([rowY, rowNodes], idx) => {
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
              nodes={canvasData.nodes}
              config={mergedConfig}
              renderOffsets={familyOffsets}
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
            nodes={canvasData.nodes}
            edges={canvasData.edges}
            edgeType={fam.edgeType}
            annotations={canvasData.annotations}
            showAutoLabels={showAutoLabels}
            autoLabels={autoLabels}
            parentOffsets={familyOffsets}
            childOffsets={familyOffsets}
            config={mergedConfig}
          />
        ))}
      </g>

      {/* Individual Nodes */}
      <g className="pedigree-nodes">
        {canvasData.nodes.map((node) => (
          <NodeShape
            key={node.id}
            node={node}
            config={mergedConfig}
            autoLabel={showAutoLabels ? autoLabels?.get(node.id) : undefined}
            renderOffsetY={0}
            scaleFactor={scaleFactor}
          />
        ))}
      </g>

      {/* Annotations Layer */}
      {canvasData.annotations && canvasData.annotations.length > 0 && (
        <AnnotationLayer
          annotations={canvasData.annotations}
          nodes={canvasData.nodes}
          config={mergedConfig}
        />
      )}

      {/* Dynamic NSGC Publication Legend Card (Bottom Right) */}
      {showLegend && styles?.showLegend !== false && (
        (() => {
          const legendItems = getActiveLegendItems(canvasData, mergedConfig.nodeStrokeColor || "#111827");
          if (legendItems.length === 0) return null;

          const cols = legendItems.length <= 4 ? legendItems.length : Math.ceil(legendItems.length / 2);
          const rows = legendItems.length <= 4 ? 1 : 2;

          const colW = 92 * scaleFactor;
          const rowH = 24 * scaleFactor;
          const padL = 12 * scaleFactor;
          const padT = 10 * scaleFactor;

          const cardW = cols * colW + padL * 2;
          const cardH = rows * rowH + padT * 2;

          const legendX = x + w - cardW - 24 * scaleFactor;
          const legendY = y + h - cardH - 18 * scaleFactor;

          const iconSize = 12 * scaleFactor;
          const fontSize = 10.5 * scaleFactor;

          return (
            <g transform={`translate(${legendX}, ${legendY})`} className="pedigree-publication-legend">
              {/* Card Container */}
              <rect
                x={0}
                y={0}
                width={cardW}
                height={cardH}
                rx={6 * scaleFactor}
                fill="#FFFFFF"
                stroke="#E5E7EB"
                strokeWidth={1.2 * scaleFactor}
                style={{ filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.05))" }}
              />

              {/* Legend Items Grid */}
              {legendItems.map((item, idx) => {
                const c = idx % cols;
                const r = Math.floor(idx / cols);
                const itemX = padL + c * colW;
                const itemY = padT + r * rowH + rowH / 2;

                return (
                  <g key={item.key} transform={`translate(${itemX}, ${itemY})`}>
                    {/* Icon centered at (iconSize/2, 0) */}
                    <g transform={`translate(${iconSize / 2}, 0)`}>
                      {item.renderIcon(iconSize, mergedConfig.nodeStrokeColor || "#111827")}
                    </g>
                    {/* Label */}
                    <text
                      x={iconSize + 8 * scaleFactor}
                      y={0}
                      dominantBaseline="central"
                      fontSize={fontSize}
                      fill="#374151"
                      fontFamily="Inter, sans-serif"
                      fontWeight="500"
                      style={{ userSelect: "none" }}
                    >
                      {item.label}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })()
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
