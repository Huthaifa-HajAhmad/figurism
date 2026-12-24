/** Finds names that cover something, and free places for them. All sizes are pixels of the screen. */

export type Box = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;
export interface Dot { x: number; y: number; r: number }

/** What a name can cover. */
export interface Surroundings {
  dots: Dot[];
  /** The other texts of the figure. */
  texts: Box[];
  paper: Box;
}

const isOnDot = (box: Box, { x, y, r }: Dot) =>
  Math.hypot(x - Math.max(box.left, Math.min(x, box.right)), y - Math.max(box.top, Math.min(y, box.bottom))) < r;

const isOnBox = (box: Box, other: Box) =>
  box.left < other.right && other.left < box.right && box.top < other.bottom && other.top < box.bottom;

export const isCovering = (box: Box, { dots, texts }: Omit<Surroundings, 'paper'>) =>
  dots.some((dot) => isOnDot(box, dot)) || texts.some((text) => isOnBox(box, text));

export const moveBox = ({ left, right, top, bottom }: Box, [x, y]: readonly [number, number]): Box =>
  ({ left: left + x, right: right + x, top: top + y, bottom: bottom + y });

const isInside = (box: Box, paper: Box) =>
  box.left > paper.left && box.right < paper.right && box.top > paper.top && box.bottom < paper.bottom;

/** In units of the drawing. */
const LONGEST_MOVEMENT = 80;
const STEPS = Array.from({ length: 41 }, (_, i) => (i - 20) * (LONGEST_MOVEMENT / 20));
/** Movements in all directions, the short ones first. */
const MOVEMENTS = STEPS.flatMap((x) => STEPS.map((y) => [x, y] as const))
  .sort((a, b) => Math.hypot(...a) - Math.hypot(...b));

/** The shortest movement to a place where the name covers nothing, or null when there is none. "scale" is the enlargement. */
export function findFreePlace(box: Box, { dots, texts, paper }: Surroundings, scale: number): readonly [number, number] | null {
  // Most of many thousand dots are too far away for every movement, so they are looked at only once.
  const reach = LONGEST_MOVEMENT * scale;
  const area = { left: box.left - reach, right: box.right + reach, top: box.top - reach, bottom: box.bottom + reach };
  const near = { dots: dots.filter((dot) => isOnDot(area, dot)), texts };
  return MOVEMENTS.find(([x, y]) => {
    const moved = moveBox(box, [x * scale, y * scale]);
    return isInside(moved, paper) && !isCovering(moved, near);
  }) ?? null;
}
