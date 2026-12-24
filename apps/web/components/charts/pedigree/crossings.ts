import { isSameRow } from "./rows";
import type { Loop, Tree } from "./tree-geometry";

const sortUnique = (values: number[]) => [...new Set(values)].sort((a, b) => a - b);
const isInside = (value: number, from: number, to: number, margin: number) => value > from + margin && value < to - margin;

/** The places where the line of a couple crosses the lines that go down from other couples and to other children. */
export function crossingsOfLoop({ loops, families, config }: Tree, loop: Loop): number[] {
  const symbolEnd = loop.rowY + config.nodeSize / 2;
  const others = loops.filter(({ edge, left, right }) => edge.id !== loop.edge.id && isSameRow(left.y, loop.rowY) && isSameRow(right.y, loop.rowY));
  const downwards = [
    ...others.filter(({ y }) => isInside(loop.y, symbolEnd, y, 0)).flatMap(({ left, right }) => [left.x, right.x]),
    ...families.filter(({ rowY, startY, barY }) => isSameRow(rowY, loop.rowY) && isInside(loop.y, startY, barY, 0)).map(({ startX }) => startX),
  ];
  return sortUnique(downwards.filter((x) => isInside(x, loop.left.x, loop.right.x, 5)));
}

/** The heights where a line that goes down crosses the lines of couples and the bars over children. */
export function crossingsOfDrop({ loops, families }: Tree, x: number, top: number, bottom: number, ownEdgeId?: string): number[] {
  const sideways = [
    ...loops.filter(({ edge, left, right }) => edge.id !== ownEdgeId && isInside(x, left.x, right.x, -1)).map(({ y }) => y),
    ...families.flatMap(({ startX, barLeft, barRight, barY, stepY }) => {
      const center = (barLeft + barRight) / 2;
      const isOnBar = stepY === undefined ? isInside(x, Math.min(startX, barLeft), Math.max(startX, barRight), 1) : isInside(x, barLeft, barRight, 1);
      const isOnStep = stepY !== undefined && isInside(x, Math.min(startX, center), Math.max(startX, center), 1);
      return [...(isOnBar ? [barY] : []), ...(isOnStep ? [stepY] : [])];
    }),
  ];
  return sortUnique(sideways.filter((y) => isInside(y, top, bottom, 5)));
}
