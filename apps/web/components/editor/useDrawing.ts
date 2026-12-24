import { useEffect } from 'react';

/** Reading a large drawing needs time, so it waits until the drawing stands still for this many milliseconds. */
export const REST = 200;

interface DrawingState {
  /** Everything that the drawing shows. The family tree changes its parts in place, and then no part comes or goes. */
  figure: object;
  isNeeded?: boolean;
}

/** Calls "read" when the drawing stands still after a change. */
export function useDrawing(canvasRef: React.RefObject<HTMLElement | null>, read: (canvas: HTMLElement) => void, { figure, isNeeded = true }: DrawingState) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isNeeded) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const wait = () => {
      clearTimeout(timer);
      timer = setTimeout(() => read(canvas), REST);
    };
    wait();
    const observer = new MutationObserver(wait);
    observer.observe(canvas, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [canvasRef, read, figure, isNeeded]);
}
