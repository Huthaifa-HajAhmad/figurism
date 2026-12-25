import { ROW_TOLERANCE } from "@/lib/pedigree/layout-shared";
import type { PedigreeNode } from "@/lib/pedigree/types";

export const isSameRow = (a: number, b: number) => Math.abs(a - b) <= ROW_TOLERANCE;

/** Groups people into generations: people at almost the same height belong together. Top row first. */
export function groupIntoRows(nodes: PedigreeNode[]): PedigreeNode[][] {
  const rows = new Map<number, PedigreeNode[]>();
  for (const node of nodes) {
    const rowY = Math.round(node.y / 40) * 40;
    rows.set(rowY, [...(rows.get(rowY) ?? []), node]);
  }
  return [...rows.entries()].sort(([a], [b]) => a - b).map(([, row]) => row);
}
