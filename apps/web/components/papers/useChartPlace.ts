import { useMemo } from 'react';
import { layOutFigure } from '@/components/composer/composition';
import type { SavedFigure } from '@/lib/figures/types';
import { createPaperFigure, figureAddress, findChart, type Paper } from '@/lib/papers/paper';
import { usePaper } from './usePaper';

/** The paper of the chart that is open in the editor. Null for a chart that is in no paper. */
export function useChartPlace(chartId: string | undefined, pageId: string | undefined, { papers, charts }: { papers: Paper[]; charts: SavedFigure[] }) {
  const found = findChart(papers, chartId, pageId);
  const { paper, change, saveState } = usePaper(found?.paper.id);
  const figure = paper?.figures.find(({ id }) => id === found!.figure.id);
  const layout = useMemo(() => (paper && figure ? layOutFigure(paper, figure, charts) : null), [paper, figure, charts]);
  if (!found || !paper || !figure || !layout) return { isLoading: found !== null, place: null };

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
