import { useEffect, useState } from 'react';
import { findMarks } from '@/components/charts/row-marks';
import type { RowMarks } from './table-rows';

/** The marks that the figure shows now. The chart draws itself again after every change, so this list follows the drawing. */
export function useRowMarks(canvasRef: React.RefObject<HTMLElement | null>, isNeeded: boolean): RowMarks {
  const [marks, setMarks] = useState<RowMarks>(new Map());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isNeeded) return;
    const read = () => setMarks(findMarks(canvas));
    read();
    const observer = new MutationObserver(read);
    observer.observe(canvas, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [canvasRef, isNeeded]);

  return marks;
}
