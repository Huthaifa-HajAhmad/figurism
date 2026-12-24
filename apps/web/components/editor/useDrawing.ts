import { useEffect } from 'react';

/** Calls "read" now and after every change of the drawing. The chart draws itself again whenever the figure changes. */
export function useDrawing(canvasRef: React.RefObject<HTMLElement | null>, read: (canvas: HTMLElement) => void, isNeeded = true) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isNeeded) return;
    read(canvas);
    const observer = new MutationObserver(() => read(canvas));
    observer.observe(canvas, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [canvasRef, read, isNeeded]);
}
