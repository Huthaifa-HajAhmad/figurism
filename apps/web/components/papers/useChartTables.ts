import { useEffect, useState } from 'react';
import { loadFigure } from '@/lib/figures/tables';
import type { ChartRecord, SavedFigure } from '@/lib/figures/types';
import type { PaperFigure } from '@/lib/papers/paper';

export interface ChartTables {
  /** A chart without its table is left out, like a chart that was deleted. */
  charts: SavedFigure[];
  /** True while a table is on its way. The charts from before stay until then. */
  isLoading: boolean;
  /** False until the first charts are there. */
  hasLoaded: boolean;
}

/** One object, so that nothing draws itself again for it. */
const NO_CHARTS: SavedFigure[] = [];

/** Loads the tables of these charts. A drawing starts again when it gets new objects, so they stay the same until a chart changes. Null: the charts are not known yet. */
export function useChartTables(records: ChartRecord[] | null): ChartTables {
  const [loaded, setLoaded] = useState<{ key: string; charts: SavedFigure[] } | null>(null);
  const key = records && records.map(({ id, tableId, updatedAt }) => `${id} ${tableId} ${updatedAt}`).join('\n');

  useEffect(() => {
    if (!records || key === null) return;
    let isCurrent = true;
    Promise.all(records.map(loadFigure)).then((charts) => {
      if (isCurrent) setLoaded({ key, charts: charts.filter((chart) => chart !== null) });
    });
    return () => { isCurrent = false; };
    // The key says everything about the records that matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { charts: loaded?.charts ?? NO_CHARTS, isLoading: loaded?.key !== key, hasLoaded: loaded !== null };
}

/** The saved charts that these figures of a paper show. */
export function chartsOf(figures: PaperFigure[], charts: ChartRecord[]): ChartRecord[] {
  const shown = new Set(figures.flatMap(({ panels }) => panels.map(({ chartId }) => chartId)));
  return charts.filter(({ id }) => shown.has(id));
}
