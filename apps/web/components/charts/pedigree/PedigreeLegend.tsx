import React from "react";
import { BODY_FONT } from "@/lib/charts/fonts";
import type { EditorStyles } from "@/lib/figures/types";
import { LEGEND_FONT_SIZE, LINE_HEIGHT, TEXT_START, type LegendPlace } from "../chart-legend";
import { STILLBIRTH_SIZE, type PedigreeEdge, type PedigreeNode } from "@/lib/pedigree/types";

type Family = { nodes: PedigreeNode[]; edges: PedigreeEdge[] };

interface Entry {
  label: string;
  isShown: (family: Family) => boolean;
  icon: (stroke: string) => React.ReactNode;
}

/** The size of a symbol in the legend. Its middle is at (0, 0). */
const SIZE = 12;
const HALF = SIZE / 2;

const Square = ({ stroke, fill = "#FFFFFF", size = SIZE }: { stroke: string; fill?: string; size?: number }) => (
  <rect x={-size / 2} y={-size / 2} width={size} height={size} fill={fill} stroke={stroke} strokeWidth={1.5} />
);
const Circle = ({ stroke }: { stroke: string }) => <circle r={HALF} fill="#FFFFFF" stroke={stroke} strokeWidth={1.5} />;
const Slash = ({ stroke }: { stroke: string }) => <line x1={-HALF - 2} y1={HALF + 2} x2={HALF + 2} y2={-HALF - 2} stroke={stroke} strokeWidth={1.5} />;

const ENTRIES: Entry[] = [
  { label: "Male", isShown: () => true, icon: (stroke) => <Square stroke={stroke} /> },
  { label: "Female", isShown: () => true, icon: (stroke) => <Circle stroke={stroke} /> },
  { label: "Affected", isShown: ({ nodes }) => nodes.some((node) => node.affected), icon: (stroke) => <Square stroke={stroke} fill={stroke} /> },
  {
    label: "Carrier",
    isShown: ({ nodes }) => nodes.some((node) => node.carrier),
    icon: (stroke) => <><Circle stroke={stroke} /><circle r={SIZE * 0.28} fill={stroke} /></>,
  },
  {
    label: "Deceased",
    isShown: ({ nodes }) => nodes.some((node) => node.deceased && !node.stillbirth),
    icon: (stroke) => <><Square stroke={stroke} /><Slash stroke={stroke} /></>,
  },
  {
    label: "Proband",
    isShown: ({ nodes }) => nodes.some((node) => node.proband),
    icon: (stroke) => (
      <>
        <line x1={-2} y1={HALF} x2={HALF} y2={-2} stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
        <polygon points={`${HALF + 1},-3 ${HALF - 1},3 ${HALF - 5},-1`} fill={stroke} />
        <text x={-5} y={HALF + 2} textAnchor="middle" fontFamily={BODY_FONT} fontSize={10} fontWeight="bold" fill={stroke}>P</text>
      </>
    ),
  },
  {
    label: "Consanguineous",
    isShown: ({ edges }) => edges.some((edge) => edge.type === "consanguinity"),
    icon: (stroke) => [-2.2, 2.2].map((y) => <line key={y} x1={-HALF - 1} y1={y} x2={HALF + 1} y2={y} stroke={stroke} strokeWidth={1.4} />),
  },
  {
    label: "Stillbirth (SB)",
    isShown: ({ nodes }) => nodes.some((node) => node.stillbirth || node.type === "sab"),
    icon: (stroke) => <><Square stroke={stroke} size={SIZE * STILLBIRTH_SIZE} /><Slash stroke={stroke} /></>,
  },
];

/** Only the symbols that appear in this family are explained. */
export const legendItems = (family: Family, color: string) => ENTRIES.filter(({ isShown }) => isShown(family)).map(({ label }) => ({ label, color }));

/** Explains the symbols, at the places that layoutFrame found for them. */
export function PedigreeLegend({ places, styles }: { places: LegendPlace[]; styles?: EditorStyles }) {
  return (
    <g className="pedigree-publication-legend">
      {places.map(({ label, lines, color, x, y }) => (
        <g key={label} transform={`translate(${x}, ${y})`}>
          <g transform={`translate(${HALF + 1}, 0)`}>{ENTRIES.find((entry) => entry.label === label)!.icon(color)}</g>
          <text fontFamily={styles?.fontFamily || BODY_FONT} fontSize={LEGEND_FONT_SIZE} fill="#374151">
            {lines.map((line, i) => <tspan key={i} x={TEXT_START} y={4 + i * LINE_HEIGHT}>{line}</tspan>)}
          </text>
        </g>
      ))}
    </g>
  );
}
