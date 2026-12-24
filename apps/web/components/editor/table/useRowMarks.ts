import { useCallback, useState } from 'react';
import { findMarks } from '@/components/charts/row-marks';
import { useDrawing } from '../useDrawing';
import type { RowMarks } from './table-rows';

/** The marks that the figure shows now. */
export function useRowMarks(canvasRef: React.RefObject<HTMLElement | null>, isNeeded: boolean): RowMarks {
  const [marks, setMarks] = useState<RowMarks>(new Map());
  useDrawing(canvasRef, useCallback((canvas) => setMarks(findMarks(canvas)), []), isNeeded);
  return marks;
}
