import type { EditorStyles } from "@/lib/figures/types";
import type { Frame } from "./chart-frame";
import { textWidth } from "./chart-notes";

type Point = [x: number, y: number];

/**
 * The place that the user chose for a name, from its point to the middle of the name on its base line.
 * A smaller panel can have no space there, and then the chart chooses the place.
 */
export function findMovedPlace(styles: EditorStyles | undefined, name: string, [cx, cy]: Point, { innerWidth, innerHeight, margin }: Frame): Point | undefined {
  const offset = styles?.nameOffsets?.[name];
  if (!offset) return undefined;
  const [x, y] = [cx + offset[0], cy + offset[1]];
  const isOnPaper = x > -margin.left && x < innerWidth + margin.right && y > -margin.top && y < innerHeight + margin.bottom;
  return isOnPaper ? offset : undefined;
}

/** The nearest end of a moved name, for the thin line from its point. */
export function lineEnd([x, y]: Point, name: string, fontSize: number): Point {
  const half = textWidth([name], fontSize) / 2 + 2;
  return [Math.max(x - half, Math.min(0, x + half)), y < 0 ? y + 2 : Math.max(0, y - fontSize + 1)];
}
