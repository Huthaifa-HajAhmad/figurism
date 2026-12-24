import { ascending, range } from 'd3';

/** Above this number, looking for a free place for every point takes too long. */
const MOST_COMPARED = 300;
const GOLDEN_RATIO = 0.618034;

/** The best place for one point: the one closest to the middle where it touches no other point, or else the one with the most room. */
function findPlace(y: number, placed: { x: number; y: number }[], places: number[], diameter: number): number {
  const near = placed.filter((point) => Math.abs(point.y - y) < diameter);
  if (near.length === 0) return 0;
  const rooms = places.map((x) => Math.min(...near.map((point) => Math.hypot(point.x - x, point.y - y))));
  const free = rooms.findIndex((room) => room >= diameter);
  return places[free >= 0 ? free : rooms.indexOf(Math.max(...rooms))];
}

/**
 * Moves the points of one group sideways, so that points with similar values do not hide each other.
 * Gives the distance of each point from the middle. The same data always gives the same places.
 */
export function spreadPoints(heights: number[], radius: number, width: number): number[] {
  const order = range(heights.length).sort((a, b) => ascending(heights[a], heights[b]));
  const reach = Math.max(0, width / 2 - radius);
  const offsets = Array<number>(heights.length).fill(0);

  if (heights.length > MOST_COMPARED) {
    // These steps never repeat a place, and neighbours in the order stand far apart.
    order.forEach((index, i) => { offsets[index] = (((i * GOLDEN_RATIO) % 1) * 2 - 1) * reach; });
    return offsets;
  }
  // From the middle to both sides, half a pixel at a time.
  const places = [0, ...range(0.5, reach + 0.01, 0.5).flatMap((x) => [x, -x])];
  const placed: { x: number; y: number }[] = [];
  for (const index of order) {
    const y = heights[index];
    offsets[index] = findPlace(y, placed, places, 2 * radius);
    placed.push({ x: offsets[index], y });
  }
  return offsets;
}
