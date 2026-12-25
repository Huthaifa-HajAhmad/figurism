import React from "react";
import type { CanvasConfig, PedigreeNode } from "@/lib/pedigree/types";

type Point = [x: number, y: number];
type Quarter = "q1" | "q2" | "q3" | "q4";

/** The quarters of a symbol from the upper right, against the clock. Each one lies between two of its outer points. */
const QUARTERS: Record<Quarter, [from: Point, to: Point]> = {
  q1: [[0, -1], [1, 0]],
  q2: [[-1, 0], [0, -1]],
  q3: [[0, 1], [-1, 0]],
  q4: [[1, 0], [0, 1]],
};

const HALVES: Record<string, string> = {
  quadrant: "q1",
  "left-half": "q2,q3",
  "right-half": "q1,q4",
  "top-half": "q1,q2",
  "bottom-half": "q3,q4",
};

const PATTERNS = ["striped", "cross-hatched", "dots"];

const colorOfQuarter = (node: PedigreeNode, quarter: Quarter) => ({ q1: node.colorQ1, q2: node.colorQ2, q3: node.colorQ3, q4: node.colorQ4 })[quarter];

/** How the inside of a symbol is filled: "none", "solid", a pattern, or a list of quarters. */
const readShading = (node: PedigreeNode) => node.shading || (node.affected ? "solid" : "none");

function findFill(node: PedigreeNode, stroke: string): string {
  const shading = readShading(node);
  if (shading === "solid") return node.color || stroke;
  if (PATTERNS.includes(shading)) return `url(#shading-${shading})`;
  if (node.color2 && shading in HALVES) return node.color2;
  return node.carrier ? "rgba(13, 115, 119, 0.12)" : "#FFFFFF";
}

/** The shape stands for the sex, or for a pregnancy that did not lead to a birth ("sab"). */
function Outline({ type, size, ...paint }: { type: PedigreeNode["type"]; size: number } & React.SVGAttributes<SVGElement>) {
  const half = size / 2;
  if (type === "male") return <rect x={-half} y={-half} width={size} height={size} {...paint} />;
  if (type === "female") return <circle cx={0} cy={0} r={half} {...paint} />;
  if (type === "sab") return <polygon points={`0,${-size * 0.36} ${-size * 0.38},${size * 0.26} ${size * 0.38},${size * 0.26}`} {...paint} />;
  return <polygon points={`0,${-half} ${half},0 0,${half} ${-half},0`} {...paint} />;
}

function ShadedQuarter({ type, quarter, half, fill }: { type: PedigreeNode["type"]; quarter: Quarter; half: number; fill: string }) {
  const [from, to] = QUARTERS[quarter].map(([x, y]) => [x * half, y * half]);
  if (type === "male") {
    return <rect x={Math.min(0, from[0] + to[0])} y={Math.min(0, from[1] + to[1])} width={half} height={half} fill={fill} pointerEvents="none" />;
  }
  if (type === "female") return <path d={`M 0 0 L ${from.join(" ")} A ${half} ${half} 0 0 1 ${to.join(" ")} Z`} fill={fill} pointerEvents="none" />;
  return <polygon points={`0,0 ${from.join(",")} ${to.join(",")}`} fill={fill} pointerEvents="none" />;
}

/** The square, circle, diamond or triangle of a person, with its shading. */
export function PersonSymbol({ node, size, config }: { node: PedigreeNode; size: number; config: CanvasConfig }) {
  const { nodeStrokeColor: stroke, edgeWidthNormal } = config;
  const shading = readShading(node);
  const parts = (HALVES[shading] ?? shading).split(",");
  const quarters = node.type === "sab" ? [] : (Object.keys(QUARTERS) as Quarter[]).filter((quarter) => parts.includes(quarter));
  return (
    <>
      <Outline type={node.type} size={size} fill={findFill(node, stroke)} />
      {quarters.map((quarter) => (
        <ShadedQuarter key={quarter} type={node.type} quarter={quarter} half={size / 2} fill={colorOfQuarter(node, quarter) || node.color || stroke} />
      ))}
      <Outline type={node.type} size={size} fill="none" stroke={stroke} strokeWidth={edgeWidthNormal} />
    </>
  );
}
