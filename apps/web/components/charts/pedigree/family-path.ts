import { crossingsOfDrop, crossingsOfLoop } from "./crossings";
import type { Family, Tree } from "./tree-geometry";
import { TWIN_DROP, type PedigreeNode } from "@/lib/pedigree/types";

/** A line down that jumps over the lines it crosses. */
function drawDown(x: number, from: number, to: number, crossings: number[], radius: number): string {
  let path = `M ${x} ${from}`;
  let last = from;
  for (const y of crossings) {
    // Two crossings close to each other share one longer jump.
    path += y - radius < last + 10
      ? ` A ${radius} ${(y + radius - last) / 2} 0 0 1 ${x} ${y + radius}`
      : ` L ${x} ${y - radius} A ${radius} ${radius} 0 0 1 ${x} ${y + radius}`;
    last = y + radius;
  }
  return `${path} L ${x} ${to}`;
}

type DrawDown = (x: number, from: number, to: number, ownEdgeId?: string) => string;

function drawTwins(tree: Tree, members: PedigreeNode[], barY: number, down: DrawDown): string[] {
  const middle = members.reduce((sum, { x }) => sum + x, 0) / members.length;
  const partY = barY + TWIN_DROP;
  const top = (node: PedigreeNode) => node.y - tree.config.nodeSize / 2;
  const inOrder = [...members].sort((a, b) => a.x - b.x);
  const [first, last] = [inOrder[0], inOrder[inOrder.length - 1]];
  const isIdentical = tree.edges.some((edge) => edge.targetId === first.id && edge.twinGroup && edge.twinType === "m");
  const identicalY = (partY + top(first)) / 2;
  return [
    down(middle, barY, partY),
    ...members.map((member) => `M ${middle} ${partY} L ${member.x} ${top(member)}`),
    ...(isIdentical ? [`M ${(middle + first.x) / 2} ${identicalY} L ${(middle + last.x) / 2} ${identicalY}`] : []),
  ];
}

/** Where the line leaves the parents. It starts a little higher when the line of the couple makes a jump there. */
function findStartY(tree: Tree, { loop, startX, startY }: Family): number {
  if (!loop) return startY;
  const isOnJump = crossingsOfLoop(tree, loop).some((x) => Math.abs(x - startX) < 1);
  return startY - (isOnJump ? 6 : 0) + (loop.edge.type === "consanguinity" ? 1.75 : 0);
}

/** All lines from the parents to their children, as one SVG path. */
export function drawFamily(tree: Tree, family: Family): string {
  const { nodeSize, showEdgeBridges, edgeArcRadius } = tree.config;
  const { children, twins, couple, startX, barLeft, barRight, barY, stepY } = family;
  const down: DrawDown = (x, from, to, ownEdgeId) =>
    drawDown(x, from, to, showEdgeBridges ? crossingsOfDrop(tree, x, from, to, ownEdgeId) : [], edgeArcRadius);
  const top = (node: PedigreeNode) => node.y - nodeSize / 2;
  const startY = findStartY(tree, family);
  const [only] = children;

  if (children.length === 1 && Math.abs(startX - only.x) < 1) return down(startX, startY, top(only), couple?.id);
  if (children.length === 1 && family.parents.length === 1) {
    return [down(startX, startY, barY), `M ${startX} ${barY} L ${only.x} ${barY}`, down(only.x, barY, top(only))].join(" ");
  }
  const center = (barLeft + barRight) / 2;
  return [
    down(startX, startY, stepY ?? barY, couple?.id),
    ...(stepY === undefined ? [] : [`M ${startX} ${stepY} L ${center} ${stepY} L ${center} ${barY}`]),
    `M ${barLeft} ${barY} L ${barRight} ${barY}`,
    ...twins.flatMap((members) => drawTwins(tree, members, barY, down)),
    ...children.filter((child) => !twins.some((members) => members.includes(child))).map((child) => down(child.x, barY, top(child))),
  ].join(" ");
}
