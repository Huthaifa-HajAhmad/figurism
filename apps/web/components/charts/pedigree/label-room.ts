import { groupIntoRows } from "./rows";
import { describeTree } from "./tree-geometry";
import type { PedigreeNode, People } from "@/lib/pedigree/types";

/**
 * Moves generations down where the labels of the parents need more room.
 * A whole generation moves together, so couples stay on one line.
 */
export function makeRoomForLabels(people: People): PedigreeNode[] {
  let moved = people.nodes;
  const isDone = new Set<string>();
  for (const row of groupIntoRows(people.nodes)) {
    const ids = new Set(row.map(({ id }) => id));
    const { families } = describeTree({ ...people, nodes: moved }, ({ id }) => ids.has(id));
    const offset = Math.max(0, ...families.map(({ missingRoom }) => missingRoom));
    // The generations below move as well, so that they keep their distance.
    moved = moved.map((node) => (isDone.has(node.id) ? node : { ...node, y: node.y + offset }));
    row.forEach(({ id }) => isDone.add(id));
  }
  return moved;
}
