import { useCallback, useEffect, useState } from 'react';
import { findMarks } from '@/components/charts/row-marks';
import type { FigureEditor } from '../useFigureEditor';
import { useDrawing } from '@/components/workspace/useDrawing';
import type { RowMarks } from './table-rows';

/** The marks that the figure shows now. */
export function useRowMarks({ figure, data }: Pick<FigureEditor, 'figure' | 'data'>, canvasRef: React.RefObject<HTMLElement | null>, isNeeded: boolean): RowMarks {
  const [marks, setMarks] = useState<RowMarks>(new Map());
  const read = useCallback((canvas: HTMLElement) => setMarks(findMarks(canvas)), []);
  useDrawing(canvasRef, read, { figure, isNeeded });
  // A table that opens, or a new table, needs its marks at once.
  useEffect(() => {
    if (isNeeded && canvasRef.current) read(canvasRef.current);
  }, [canvasRef, read, data, isNeeded]);
  return marks;
}
