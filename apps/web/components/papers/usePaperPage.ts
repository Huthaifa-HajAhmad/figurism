import { useEffect, useState } from 'react';
import { useUndoKeys } from '@/components/editor/useUndoKeys';
import { createPaperFigure, figureAddress, moveFigure, type Paper, type PaperFigure } from '@/lib/papers/paper';
import { chartsOf, useChartTables } from './useChartTables';
import { useLibrary } from './useLibrary';
import { usePaper } from './usePaper';

/** The figure that the page shows. Another figure of the same paper opens without a new page, so undo still works. */
function useOpenFigure(openedId: string) {
  const [figureId, setFigureId] = useState(openedId);
  const [address, setAddress] = useState(openedId);
  // A link led to another figure of the same paper.
  if (openedId !== address) {
    setAddress(openedId);
    setFigureId(openedId);
  }
  useEffect(() => {
    // The user went back or forward in the browser.
    const follow = () => {
      const [, page, , id] = window.location.pathname.split('/');
      if (page === 'papers') setFigureId(id);
    };
    window.addEventListener('popstate', follow);
    return () => window.removeEventListener('popstate', follow);
  }, []);

  /** With "replaceState", the button "back" does not lead to the address before. */
  const open = (paper: Paper, id: string, method: 'pushState' | 'replaceState' = 'pushState') => {
    if (id === figureId) return;
    window.history[method](null, '', figureAddress(paper, { id }));
    setFigureId(id);
  };
  return [figureId, open] as const;
}

/** The figure that shows what a step of the history did: the open one, the one that changed, or a neighbour of a removed one. */
function findFigureOfStep(before: Paper, after: Paper, open: PaperFigure): PaperFigure {
  if (after.figures.includes(open)) return after.figures.find((figure) => !before.figures.includes(figure)) ?? open;
  const place = before.figures.indexOf(open);
  return after.figures.find(({ id }) => id === open.id) ?? after.figures[Math.min(place, after.figures.length - 1)];
}

/** A paper, the figure of it that is open, and the ways to change the list of figures. */
export function usePaperPage(paperId: string, openedId: string) {
  const { undo, redo, ...editor } = usePaper(paperId);
  const { charts, isLoaded, isComplete } = useLibrary();
  const [figureId, open] = useOpenFigure(openedId);
  const { paper, change } = editor;

  // The figure of an old address can be gone. The first figure is always there.
  const figure = paper?.figures.find(({ id }) => id === figureId) ?? paper?.figures[0];

  const tables = useChartTables(isLoaded && figure ? chartsOf([figure], charts) : null);

  /** Shows the figure that a step changed. Without that, undo could change figures that nobody sees. */
  const follow = (step: () => Paper | null) => () => {
    const after = step();
    if (paper && figure && after) open(after, findFigureOfStep(paper, after, figure).id, 'replaceState');
  };
  const steps = { undo: follow(undo), redo: follow(redo) };
  useUndoKeys(steps.undo, steps.redo);

  return {
    editor: { ...editor, ...steps }, figure, charts, tables,
    isReady: tables.hasLoaded, isComplete,
    openFigure: (id: string) => open(paper!, id),
    addFigure: () => {
      const added = createPaperFigure();
      change(({ figures }) => ({ figures: [...figures, added] }));
      open(paper!, added.id);
    },
    moveFigure: (step: 1 | -1) => change(({ figures }) => ({ figures: moveFigure(figures, figure!.id, step) })),
    removeFigure: ({ id }: PaperFigure) => {
      const others = paper!.figures.filter((other) => other.id !== id);
      const next = others[Math.max(0, paper!.figures.findIndex((other) => other.id === id) - 1)];
      change(() => ({ figures: others }));
      open(paper!, next.id);
    },
  };
}

export type PaperPage = ReturnType<typeof usePaperPage>;
