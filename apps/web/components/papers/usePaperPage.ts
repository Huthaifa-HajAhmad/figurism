import { useEffect, useState } from 'react';
import { useUndoKeys } from '@/components/editor/useUndoKeys';
import { createPaperFigure, figureAddress, moveFigure, type Paper, type PaperFigure } from '@/lib/papers/paper';
import { useLibrary } from './useLibrary';
import { usePaper } from './usePaper';

/** The figure that the page shows. Another figure of the same paper opens without a new page, so undo still works. */
function useOpenFigure(openedId: string) {
  const [figureId, setFigureId] = useState(openedId);
  useEffect(() => {
    // The user went back or forward in the browser.
    const follow = () => {
      const [, page, , id] = window.location.pathname.split('/');
      if (page === 'papers') setFigureId(id);
    };
    window.addEventListener('popstate', follow);
    return () => window.removeEventListener('popstate', follow);
  }, []);

  const open = (paper: Paper, id: string) => {
    if (id === figureId) return;
    window.history.pushState(null, '', figureAddress(paper, { id }));
    setFigureId(id);
  };
  return [figureId, open] as const;
}

/** A paper, the figure of it that is open, and the ways to change the list of figures. */
export function usePaperPage(paperId: string, openedId: string) {
  const editor = usePaper(paperId);
  const { charts, isLoaded, isComplete } = useLibrary();
  const [figureId, open] = useOpenFigure(openedId);
  const { paper, change, undo, redo } = editor;
  useUndoKeys(undo, redo);

  // Undo can take back a figure that was just added. The first figure is always there.
  const figure = paper?.figures.find(({ id }) => id === figureId) ?? paper?.figures[0];

  return {
    editor, figure, charts,
    isReady: isLoaded, isComplete,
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
