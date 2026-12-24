import React from "react";
import { BODY_FONT } from "@/lib/charts/fonts";
import type { CanvasData } from "./types";

interface LegendItem {
  key: string;
  label: string;
  renderIcon: (s: number, stroke: string) => React.ReactNode;
}

/** Only the symbols that appear in this family are explained. */
export function getActiveLegendItems(canvasData: CanvasData): LegendItem[] {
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
          <text x={-s * 0.9} y={s * 0.9} textAnchor="middle" fontSize={s * 0.75} fontWeight="bold" fill={strk} fontFamily={BODY_FONT}>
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
          <text x={s / 2 + 2} y={s / 2} fontSize={s * 0.65} fontWeight="bold" fill={strk} fontFamily={BODY_FONT}>
            SB
          </text>
        </>
      ),
    });
  }

  return items;
}

/** The size of the legend box, and how its entries are spread over columns. */
export function legendSize(itemCount: number, scaleFactor: number) {
  const rows = itemCount <= 4 ? 1 : 2;
  const columns = Math.ceil(itemCount / rows);
  return {
    columns,
    width: (columns * 92 + 24) * scaleFactor,
    height: (rows * 24 + 20) * scaleFactor,
  };
}

interface PedigreeLegendProps {
  items: LegendItem[];
  size: ReturnType<typeof legendSize>;
  x: number;
  y: number;
  scaleFactor: number;
  stroke: string;
}

export function PedigreeLegend({ items, size, x, y, scaleFactor, stroke }: PedigreeLegendProps) {
  const iconSize = 12 * scaleFactor;
  return (
    <g transform={`translate(${x}, ${y})`} className="pedigree-publication-legend">
      <rect
        width={size.width}
        height={size.height}
        rx={6 * scaleFactor}
        fill="#FFFFFF"
        stroke="#E5E7EB"
        strokeWidth={1.2 * scaleFactor}
      />
      {items.map((item, index) => {
        const itemX = (12 + (index % size.columns) * 92) * scaleFactor;
        const itemY = (22 + Math.floor(index / size.columns) * 24) * scaleFactor;
        return (
          <g key={item.key} transform={`translate(${itemX}, ${itemY})`}>
            <g transform={`translate(${iconSize / 2}, 0)`}>{item.renderIcon(iconSize, stroke)}</g>
            <text
              x={iconSize + 8 * scaleFactor}
              y={0}
              dominantBaseline="central"
              fontSize={10.5 * scaleFactor}
              fill="#374151"
              fontFamily={BODY_FONT}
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
}
