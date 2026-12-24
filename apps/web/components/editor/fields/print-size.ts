import { createContext, useContext } from 'react';
import { pointsPerUnit } from '@/lib/charts/print-scale';

/** The journal of the figure. The fields use it to show sizes as they are in print. */
export const FigureJournal = createContext<string | undefined>(undefined);

/** Writes a size of the chart in points, the unit of the journals. */
export const formatPoints = (units: number, journalPreset?: string) => `${Number((units * pointsPerUnit(journalPreset)).toFixed(1))} pt`;

export function usePrintSize() {
  const journalPreset = useContext(FigureJournal);
  return (units: number) => formatPoints(units, journalPreset);
}
