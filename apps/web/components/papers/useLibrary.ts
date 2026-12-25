import { useCallback, useEffect, useState } from 'react';
import { getSavedFigures } from '@/lib/figures/storage';
import type { Draft } from '@/lib/figures/drafts';
import type { ChartRecord } from '@/lib/figures/types';
import type { Paper } from '@/lib/papers/paper';
import { getPapers } from '@/lib/papers/storage';

interface Library {
  papers: Paper[];
  /** Without their tables, see `useChartTables`. */
  charts: ChartRecord[];
  /** Changes in this browser that were never saved. */
  drafts: Draft[];
  /** False when the server could not be asked, so a signed-in user may have more than this. */
  isComplete: boolean;
  isLoaded: boolean;
}

/** All papers and all charts of the user. They are read again when `version` changes, for example after saving. */
export function useLibrary(version?: unknown) {
  const [library, setLibrary] = useState<Library>({ papers: [], charts: [], drafts: [], isComplete: true, isLoaded: false });

  const reload = useCallback(async () => {
    const [papers, charts] = await Promise.all([getPapers(), getSavedFigures()]);
    setLibrary({ papers: papers.items, charts: charts.figures, drafts: charts.drafts, isComplete: papers.isComplete && charts.isComplete, isLoaded: true });
  }, []);
  useEffect(() => { reload(); }, [reload, version]);

  return { ...library, reload };
}
