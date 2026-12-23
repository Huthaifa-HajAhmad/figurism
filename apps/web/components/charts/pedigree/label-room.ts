import { groupFamiliesByParents } from "./layout-shared";
import { computeFamilyChildYOffset } from "./SibshipGroup";
import type { CanvasConfig, CanvasData } from "./types";

/** The parents of every child, one entry for each group of brothers and sisters. */
export function findFamilies(edges: CanvasData["edges"]) {
  const childParents = new Map<string, string[]>();
  for (const edge of edges) {
    if (edge.type !== "parent-child") continue;
    childParents.set(edge.targetId, [...(childParents.get(edge.targetId) ?? []), edge.sourceId]);
  }
  return groupFamiliesByParents(childParents);
}

/** Groups people into generations: people at almost the same height belong together. Top row first. */
export function groupIntoRows(nodes: CanvasData["nodes"]) {
  const rows = new Map<number, CanvasData["nodes"]>();
  for (const node of nodes) {
    const rowY = Math.round(node.y / 40) * 40;
    rows.set(rowY, [...(rows.get(rowY) ?? []), node]);
  }
  return [...rows.entries()].sort(([a], [b]) => a - b).map(([, row]) => row);
}

/**
 * Moves generations down where the labels of the parents need more room.
 * A whole generation moves together, so couples stay on one line.
 */
export function makeRoomForLabels(
  canvasData: CanvasData,
  config: CanvasConfig,
  showAutoLabels: boolean,
  autoLabels?: Map<string, string>
): CanvasData["nodes"] {
  const { nodes, edges, annotations = [] } = canvasData;
  const families = findFamilies(edges);
  const offsets = new Map<string, number>();
  let rowOffset = 0;

  for (const row of groupIntoRows(nodes)) {
    const rowIds = new Set(row.map((node) => node.id));
    for (const { parentIds, childIds } of families) {
      const children = childIds.filter((id) => rowIds.has(id));
      const needed = computeFamilyChildYOffset(
        parentIds, children, nodes, annotations, config.nodeSize, showAutoLabels, autoLabels, offsets, edges, config
      );
      rowOffset = Math.max(rowOffset, ...needed.values());
    }
    for (const id of rowIds) offsets.set(id, rowOffset);
  }
  return nodes.map((node) => ({ ...node, y: node.y + offsets.get(node.id)! }));
}
