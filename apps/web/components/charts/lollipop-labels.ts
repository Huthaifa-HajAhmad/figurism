import { textWidth } from "./chart-notes";

export const NAME_SIZE = 10;
const ROW = 12;
/** A name can stand up to this many rows above its head, with a line down to it. */
const MOST_ROWS = 5;

interface Box { left: number; right: number; top: number; bottom: number }

/** The head of a lollipop with the radius r, and the lower end of its line. */
export interface Head { name: string; x: number; y: number; r: number; bottom: number }

export interface PlacedName {
  head: Head;
  x: number;
  /** The baseline of the text. */
  y: number;
  anchor: "start" | "middle" | "end";
  /** The line from a raised name down to its head, from top to bottom. */
  line?: [top: number, bottom: number];
}

const touches = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** The places for one name, the best one first: above the head, beside it, and higher up. */
function findPlaces(head: Head): (PlacedName & { boxes: Box[] })[] {
  const { name, x, y, r } = head;
  const width = textWidth([name], NAME_SIZE);
  const boxOf = (left: number, baseline: number): Box => ({ left, right: left + width, top: baseline - NAME_SIZE, bottom: baseline + 2 });
  const above = Array.from({ length: MOST_ROWS }, (_, row) => {
    const baseline = y - r - 4 - row * ROW;
    const place = { head, x, y: baseline, anchor: "middle" as const, boxes: [boxOf(x - width / 2, baseline)] };
    if (row === 0) return place;
    const line: [number, number] = [baseline + 3, y - r];
    return { ...place, line, boxes: [...place.boxes, { left: x - 1, right: x + 1, top: line[0], bottom: line[1] }] };
  });
  const [right, left] = [x + r + 4, x - r - 4];
  const beside = [
    { head, x: right, y: y + 3.5, anchor: "start" as const, boxes: [boxOf(right, y + 3.5)] },
    { head, x: left, y: y + 3.5, anchor: "end" as const, boxes: [boxOf(left - width, y + 3.5)] },
  ];
  return [above[0], ...beside, ...above.slice(1)];
}

/**
 * Finds a place for each name where it covers no other name, head or line. The highest heads choose first.
 * A name without a free place is left out, because names on top of each other cannot be read.
 */
export function placeNames(named: Head[], all: Head[], area: Omit<Box, "bottom">): PlacedName[] {
  const taken = new Map<Head, Box[]>(all.map((head) => [head, [
    { left: head.x - head.r, right: head.x + head.r, top: head.y - head.r, bottom: head.y + head.r },
    { left: head.x - 1, right: head.x + 1, top: head.y, bottom: head.bottom },
  ]]));
  const placed: (PlacedName & { boxes: Box[] })[] = [];
  for (const head of [...named].sort((a, b) => a.y - b.y)) {
    const others = [...all.filter((other) => other !== head).flatMap((other) => taken.get(other)!), ...placed.flatMap(({ boxes }) => boxes)];
    const place = findPlaces(head).find(({ boxes }) =>
      boxes.every((box) => box.left >= area.left && box.right <= area.right && box.top >= area.top && !others.some((other) => touches(box, other))));
    if (place) placed.push(place);
  }
  return placed;
}
