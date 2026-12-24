import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLibrary } from '@/components/papers/useLibrary';
import { resolveChartDimensions } from '@/lib/charts/resolve-dimensions';
import { deleteFigure, duplicateFigure } from '@/lib/figures/storage';
import { removeDraft, type Draft } from '@/lib/figures/drafts';
import type { SavedFigure } from '@/lib/figures/types';
import { addFigure, createFigureOfChart, createPaper, figureAddress, paperName, type Journal, type Paper } from '@/lib/papers/paper';
import { deletePaper, getPaper, savePaper } from '@/lib/papers/storage';

const withChart = (paper: Paper, chart: SavedFigure) =>
  addFigure(paper, createFigureOfChart(chart, resolveChartDimensions(chart.journalPreset).height));

/** The papers and charts of the user, and what the library can do with them. */
export function useLibraryActions() {
  const library = useLibrary();
  const router = useRouter();
  /** The window for a new paper. With a chart, the paper starts with it. */
  const [newPaper, setNewPaper] = useState<{ chart?: SavedFigure } | null>(null);

  const last = useRef<Promise<unknown>>(Promise.resolve());

  /** Runs a change and shows the new list, or says why the change was not possible. */
  const run = (change: () => Promise<unknown>) => {
    // One change after the other: two charts can go into the same paper before the first one is saved.
    last.current = last.current.then(change).catch((err: Error) => alert(err.message)).then(library.reload);
  };

  return {
    library, newPaper, setNewPaper,
    createPaper: (title: string, journal: Journal) => {
      const empty = createPaper(title, journal);
      const paper = newPaper?.chart ? withChart(empty, newPaper.chart) : empty;
      return savePaper(paper).then(() => router.push(figureAddress(paper, paper.figures[0])), (err: Error) => alert(err.message));
    },
    deletePaper: (paper: Paper) => {
      if (confirm(`Delete the paper "${paperName(paper)}" with its layouts and captions? Its charts stay in "Unsorted".`)) run(() => deletePaper(paper.id));
    },
    discardDraft: ({ id, title }: Draft) => {
      if (!confirm(`Discard the unsaved changes of "${title}"? This cannot be undone.`)) return;
      removeDraft(id);
      library.reload();
    },
    charts: {
      onPutInto: (chart: SavedFigure, paper: Paper | undefined) => {
        if (paper) run(async () => savePaper(withChart((await getPaper(paper.id)) ?? paper, chart)));
        else setNewPaper({ chart });
      },
      onDuplicate: ({ id }: SavedFigure) => run(() => duplicateFigure(id)),
      onDelete: ({ id, title }: SavedFigure) => {
        if (confirm(`Are you sure you want to delete "${title}"?`)) run(() => deleteFigure(id));
      },
    },
  };
}
