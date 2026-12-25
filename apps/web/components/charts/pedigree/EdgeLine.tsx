import React from "react";
import { crossingsOfLoop } from "./crossings";
import { DOUBLE_LINE, type Loop, type Tree } from "./tree-geometry";
import type { PedigreeEdge } from "@/lib/pedigree/types";

/** Two short lines across the line of a divorced couple. */
function Slashes({ x, y, width }: { x: number; y: number; width: number }) {
  const [halfHeight, halfWidth, gap] = [Math.max(5, width * 1.5), Math.max(2, width * 0.6), Math.max(2, width * 0.8)];
  return [x - gap, x + gap].map((middle) => (
    <line key={middle} x1={middle - halfWidth} y1={y + halfHeight} x2={middle + halfWidth} y2={y - halfHeight} />
  ));
}

/** Down from the first person, below the people between them, and up to the second person. "shift" is for double lines. */
function drawLoop(tree: Tree, loop: Loop, shift: number): string {
  const { left, right } = loop;
  const { nodeSize, edgeArcRadius: r, showEdgeBridges } = tree.config;
  const y = loop.y + shift;
  const jumps = (showEdgeBridges ? crossingsOfLoop(tree, loop) : []).map((x) => ` L ${x - r} ${y} A ${r} ${r} 0 0 1 ${x + r} ${y}`);
  const [from, to] = [left.x - shift, right.x + shift];
  return `M ${from} ${left.y + nodeSize / 2} L ${from} ${y}${jumps.join("")} L ${to} ${y} L ${to} ${right.y + nodeSize / 2}`;
}

/** The line between two partners who stand next to each other. */
function StraightLine({ edge, tree }: { edge: PedigreeEdge; tree: Tree }) {
  const ends = [edge.sourceId, edge.targetId].flatMap((id) => tree.nodes.find((node) => node.id === id) ?? []);
  if (ends.length < 2) return null;
  const [left, right] = ends[0].x <= ends[1].x ? ends : [ends[1], ends[0]];
  const half = tree.config.nodeSize / 2;
  const [x1, y1, x2, y2] = [left.x + half, left.y, right.x - half, right.y];
  const length = Math.hypot(x2 - x1, y2 - y1) || 1;
  const shifts = edge.type === "consanguinity" ? [DOUBLE_LINE, -DOUBLE_LINE] : [0];
  return (
    <>
      {shifts.map((shift) => {
        const [dx, dy] = [(-(y2 - y1) / length) * shift, ((x2 - x1) / length) * shift];
        return <line key={shift} x1={x1 + dx} y1={y1 + dy} x2={x2 + dx} y2={y2 + dy} />;
      })}
      {edge.type === "divorced" && <Slashes x={(x1 + x2) / 2} y={(y1 + y2) / 2} width={tree.config.edgeWidthNormal} />}
    </>
  );
}

/** The line between two partners. When other people stand between them, it runs below these people. */
export function EdgeLine({ edge, tree }: { edge: PedigreeEdge; tree: Tree }) {
  const { edgeColor, edgeWidthNormal } = tree.config;
  const loop = tree.loops.find((other) => other.edge === edge);
  return (
    <g stroke={edgeColor} strokeWidth={edgeWidthNormal} strokeDasharray={edge.type === "separated" ? "6 4" : undefined} fill="none">
      {loop
        ? (edge.type === "consanguinity" ? [DOUBLE_LINE / 2, -DOUBLE_LINE / 2] : [0]).map((shift) => <path key={shift} d={drawLoop(tree, loop, shift)} />)
        : <StraightLine edge={edge} tree={tree} />}
      {loop && edge.type === "divorced" && <Slashes x={(loop.left.x + loop.right.x) / 2} y={loop.y} width={edgeWidthNormal} />}
    </g>
  );
}
