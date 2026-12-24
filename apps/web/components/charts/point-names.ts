import { BODY_FONT } from "@/lib/charts/fonts";
import type { EditorStyles } from "@/lib/figures/types";
import type { Frame } from "./chart-frame";
import { textWidth } from "./chart-notes";
import { connectName } from "./movable-parts";
import { findMovedPlace, lineEnd } from "./moved-names";

/** A point that gets its name, at its place in the plot. */
export interface NamedPoint {
  label: string;
  x: number;
  y: number;
}

const LABEL_SIZE = 11;
const LABEL_GAP = 4;

/** Where a label can stand next to its point: 1 is right or below, -1 is left or above. */
const LABEL_SIDES = [[1, -1], [-1, -1], [1, 1], [-1, 1]] as const;

/** The first side where the label is inside the figure and does not cover a label that is already there. */
function placeLabel({ label, x: cx, y: cy }: NamedPoint, right: number, placed: { left: number; y: number; width: number }[]) {
  const width = textWidth([label], LABEL_SIZE);
  const places = LABEL_SIDES.map(([sideX, sideY]) => ({
    sideX,
    sideY,
    left: sideX > 0 ? cx + 14 : cx - 14 - width,
    y: sideY < 0 ? cy - 14 : cy + 22,
    width,
  }));
  const inside = places.filter((place) => place.left >= 0 && place.left + width <= right);
  const isFree = (place: (typeof places)[number]) =>
    placed.every((other) => Math.abs(other.y - place.y) >= LABEL_SIZE || other.left >= place.left + width + LABEL_GAP || other.left + other.width + LABEL_GAP <= place.left);
  return inside.find(isFree) ?? inside[0] ?? places[0]!;
}

/** Writes a name beside each point, with a thin line to it. The user can move the names. */
export function drawPointNames(frame: Frame, points: NamedPoint[], styles?: EditorStyles) {
  const { g, innerWidth, margin, legend } = frame;
  const hasLegendBeside = legend.some((item) => item.x > innerWidth);
  const right = innerWidth + (hasLegendBeside ? 6 : margin.right - 6);
  const placed: ReturnType<typeof placeLabel>[] = [];
  for (const point of points) {
    const { label, x: cx, y: cy } = point;
    const place = placeLabel(point, right, placed);
    // The automatic places stay the same when the user moves one name, so the other names do not jump.
    placed.push(place);
    const moved = findMovedPlace(styles, label, [cx, cy], frame);
    const [endX, endY] = moved ? lineEnd(moved, label, LABEL_SIZE) : [12 * place.sideX, 12 * place.sideY];
    g.append("line").attr("x1", cx).attr("x2", cx + endX).attr("y1", cy).attr("y2", cy + endY).attr("stroke", "#6B6860");
    const name = g.append("text")
      .attr("x", cx + (moved ? moved[0] : 14 * place.sideX))
      .attr("y", moved ? cy + moved[1] : place.y)
      .attr("text-anchor", moved ? "middle" : place.sideX > 0 ? "start" : "end")
      .attr("font-family", styles?.fontFamily || BODY_FONT)
      .attr("font-size", LABEL_SIZE)
      .attr("font-weight", "500")
      .attr("fill", "#1A1918")
      .text(label);
    connectName(name, { owner: { name: label }, point: [cx, cy] });
  }
}
