import React from "react";
import { BODY_FONT } from "@/lib/charts/fonts";
import type { CanvasConfig, PedigreeNode } from "@/lib/pedigree/types";

const TEXT_STYLE = { userSelect: "none", fontFamily: BODY_FONT } as const;

interface MarkProps {
  half: number;
  scale: number;
  stroke: string;
}

/** The arrow that points at the first person of the family who was examined. */
function ProbandArrow({ half, scale, stroke }: MarkProps) {
  return (
    <g transform={`translate(${-half - 3 * scale}, ${half + 3 * scale})`}>
      <line x1={-13 * scale} y1={13 * scale} x2={0} y2={0} stroke={stroke} strokeWidth={2.2 * scale} strokeLinecap="round" />
      <polygon points={`0,0 ${-2 * scale},${7 * scale} ${-7 * scale},${2 * scale}`} fill={stroke} />
      <text x={-18 * scale} y={17 * scale} textAnchor="middle" fontSize={11 * scale} fontWeight="bold" fill={stroke} style={TEXT_STYLE}>
        P
      </text>
    </g>
  );
}

/** A line across the symbol, from the lower left to the upper right. "overhang" is how far it goes beyond the symbol. */
function Slash({ half, stroke, overhang, width }: Omit<MarkProps, "scale"> & { overhang: number; width: number }) {
  const end = half + overhang;
  return <line x1={-end} y1={end} x2={end} y2={-end} stroke={stroke} strokeWidth={width} />;
}

function StillbirthMark({ half, scale, stroke }: MarkProps) {
  return (
    <>
      <Slash half={half} stroke={stroke} overhang={4 * scale} width={1.5 * scale} />
      <text x={half + 3 * scale} y={half + 4 * scale} textAnchor="start" fontSize={10 * scale} fill={stroke} style={{ ...TEXT_STYLE, fontWeight: 600 }}>
        SB
      </text>
    </>
  );
}

/** The text or number inside the symbol, for example "3" for three brothers. */
function InsideText({ node, scale, stroke }: { node: PedigreeNode; scale: number; stroke: string }) {
  if (node.insideText) {
    return (
      <text x={0} y={0} textAnchor="middle" dominantBaseline="central" fontSize={12 * scale} fill={node.affected ? "#FFFFFF" : stroke} style={{ ...TEXT_STYLE, fontWeight: 700 }}>
        {node.insideText}
      </text>
    );
  }
  if (node.type !== "pregnancy") return null;
  return (
    <text x={0} y={0} textAnchor="middle" dominantBaseline="central" fontSize={12 * scale} fill={stroke} style={TEXT_STYLE}>
      P
    </text>
  );
}

/** Everything on and around a symbol that is not text below it. */
export function PersonMarks({ node, size, config }: { node: PedigreeNode; size: number; config: CanvasConfig }) {
  const { nodeStrokeColor: stroke, edgeWidthNormal, carrierDotRadius, labelScale: scale } = config;
  const mark = { half: size / 2, scale, stroke };
  return (
    <>
      <InsideText node={node} scale={scale} stroke={stroke} />
      {node.carrier && !node.affected && <circle cx={0} cy={0} r={carrierDotRadius} fill={stroke} opacity={0.9} />}
      {node.deceased && !node.stillbirth && <Slash {...mark} overhang={6 * scale} width={edgeWidthNormal * 1.15} />}
      {node.stillbirth && <StillbirthMark {...mark} />}
      {node.proband && <ProbandArrow {...mark} />}
    </>
  );
}
