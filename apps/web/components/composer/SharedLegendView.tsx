import React from "react";
import { BODY_FONT } from "@/lib/charts/fonts";
import { LEGEND_FONT_SIZE, LEGEND_MARK_SIZE, type SharedLegend } from "./shared-legend";

/** Draws the shared legend. The export copies this element by its attribute "data-shared-legend". */
export function SharedLegendView({ legend, width }: { legend: SharedLegend; width: number }) {
  return (
    <svg data-shared-legend="true" width={width} height={legend.height} viewBox={`0 0 ${width} ${legend.height}`} className="block flex-shrink-0">
      {legend.items.map(({ label, color, x, y }) => (
        <g key={label} transform={`translate(${x},${y})`}>
          <rect width={LEGEND_MARK_SIZE} height={LEGEND_MARK_SIZE} rx={2} fill={color} />
          <text x={LEGEND_MARK_SIZE + 6} y={9} fontFamily={BODY_FONT} fontSize={LEGEND_FONT_SIZE} fill="#374151">{label}</text>
        </g>
      ))}
    </svg>
  );
}
