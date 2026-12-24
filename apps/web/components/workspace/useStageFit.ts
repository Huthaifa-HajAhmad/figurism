import { useLayoutEffect, useRef, useState } from 'react';

/** Space around the figure in pixels. The dock and the size line need the space below. */
const SIDE_SPACE = 2 * 28;
const HEIGHT_SPACE = 28 + 150;
const SMALLEST = 0.25;
const LARGEST = 3;

/** How much a figure must grow or shrink to fill the space. 1 means its printed size. */
export function fitScale(space: { width: number; height: number }, figure: { width: number; height: number }): number {
  // A page that is not on the screen yet has no size.
  if (!space.width || !space.height) return 1;
  const scale = Math.min((space.width - SIDE_SPACE) / figure.width, (space.height - HEIGHT_SPACE) / figure.height);
  return Math.min(LARGEST, Math.max(SMALLEST, scale));
}

/** Measures the space for the figure and returns the scale that fills it. */
export function useStageFit(figure: { width: number; height: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [space, setSpace] = useState({ width: 0, height: 0 });

  const measure = () => {
    const { clientWidth: width, clientHeight: height } = ref.current!;
    setSpace((old) => (old.width === width && old.height === height ? old : { width, height }));
  };
  // Measuring after every change keeps the figure and the panels in the same step of a movement.
  useLayoutEffect(measure);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(measure);
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);

  return { ref, scale: fitScale(space, figure) };
}
