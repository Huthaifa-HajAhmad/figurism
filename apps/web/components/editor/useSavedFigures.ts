import { useEffect, useState } from 'react';
import { getSavedFigures } from '@/lib/figures/storage';
import type { SavedFigure } from '@/lib/figures/types';

/** The saved figures. The list is read again when `version` changes, for example after saving. */
export function useSavedFigures(version: unknown): SavedFigure[] {
  const [figures, setFigures] = useState<SavedFigure[]>([]);
  useEffect(() => {
    getSavedFigures().then((list) => setFigures(list.figures));
  }, [version]);
  return figures;
}
