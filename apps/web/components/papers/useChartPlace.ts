import { useMemo } from 'react';
import { layOutFigure } from '@/components/composer/composition';
import type { ChartRecord } from '@/lib/figures/types';
import { createPaperFigure, figureAddress, findChart, type Paper } from '@/lib/papers/paper';
import { chartsOf, useChartTables } from './useChartTables';
import { usePaper } from './usePaper';

/** The paper of the chart that is open in the editor. Null for a chart that is in no paper. */
export function useChartPlace(chartId: string | undefined, pageId: string | undefined, { papers, charts }: { papers: Paper[]; charts: ChartRecord[] }) {
  const found = findChart(papers, chartId, pageId);
  const { paper, change, saveState } = usePaper(found?.paper.id);
  const figure = paper?.figures.find(({ id }) => id === found!.figure.id);
  const tables = useChartTables(figure ? chartsOf([figure], charts) : null);
  const layout = useMemo(
    () => (paper && figure ? layOutFigure(paper, figure, tables.charts, tables.isLoading) : null),
    [paper, figure, tables.charts, tables.isLoading]
  );
  // The first tables decide about a shared legend, and so about the size of the panel.
  if (!found || !paper || !figure || !layout || !tables.hasLoaded) return { isLoading: found !== null, place: null };

  const panel = layout.visiblePanels.find(({ figureId }) => figureId === chartId);
  return {
    isLoading: false,
    place: {
      paper, figure, layout, change, saveState,
      name: `Figure ${paper.figures.indexOf(figure) + 1}`,
      letter: panel?.letter,
      address: figureAddress(paper, figure),
      /** The chart is as large as its panel. A panel that the layout hides has no size. */
      size: panel && layout.slots.find(({ slotIndex }) => slotIndex === panel.slotIndex),
      /** Adds an empty figure and returns its address. */
      addFigure: () => {
        const added = createPaperFigure();
        change(({ figures }) => ({ figures: [...figures, added] }));
        return figureAddress(paper, added);
      },
    },
  };
}

export type ChartPlace = NonNullable<ReturnType<typeof useChartPlace>['place']>;
