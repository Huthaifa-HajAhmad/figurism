import { useEffect } from 'react';

const isBetween = (value: number, start: number, end: number) => value > start && value < end;

/** The box of an element, or null when the element is gone or its middle is scrolled out of the area around it ("data-scroll"). */
export function findVisibleBox(element: Element | null): DOMRect | null {
  const area = element?.closest('[data-scroll]')?.getBoundingClientRect();
  // An element that was replaced is not in the page, so it has no area around it.
  if (!area) return null;
  const box = element!.getBoundingClientRect();
  const isVisible = isBetween((box.left + box.right) / 2, area.left, area.right) && isBetween((box.top + box.bottom) / 2, area.top, area.bottom);
  return isVisible ? box : null;
}

/** The path from a line of a panel to a place in the figure. On a small screen the panel stands below the figure. */
export function threadPath(line: DOMRect, panel: DOMRect, target: DOMRect): string {
  const [targetX, targetY] = [(target.left + target.right) / 2, (target.top + target.bottom) / 2];
  if (panel.top > target.bottom) return `M${panel.width / 2} ${panel.top} L${targetX} ${target.bottom}`;
  const isLeft = panel.left < target.left;
  const [startX, endX] = isLeft ? [panel.right, target.left] : [panel.left, target.right];
  const lineY = (line.top + line.bottom) / 2;
  const middle = (startX + endX) / 2;
  return `M${startX} ${lineY} C${middle} ${lineY} ${middle} ${targetY} ${endX} ${targetY}`;
}

/**
 * Calls "draw" for every picture that the browser shows, while a line is visible.
 * Both ends of a line can move at any time (scrolling, zoom, a new drawing, an animation), and no event tells about all of these.
 * Measuring two or three boxes is cheap, and "draw" changes the page only when a value is new.
 */
export function useEveryPicture(draw: () => void) {
  useEffect(() => {
    let request = 0;
    const next = () => {
      draw();
      request = requestAnimationFrame(next);
    };
    next();
    return () => cancelAnimationFrame(request);
  }, [draw]);
}

/** Writes only the attributes that have a new value, so that the browser has nothing to do while nothing moves. */
export function writeAttributes(element: Element, values: Record<string, string | number>) {
  for (const [name, value] of Object.entries(values)) {
    if (element.getAttribute(name) !== String(value)) element.setAttribute(name, String(value));
  }
}
