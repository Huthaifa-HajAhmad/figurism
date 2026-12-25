import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { figureCopies } from '@/lib/figures/local-copies';
import { getFigureById, getFigureTime } from '@/lib/figures/storage';
import type { SavedFigure } from '@/lib/figures/types';

interface OpenFigure {
  figureId: string | undefined;
  /** The time of the stored version that the page knows. */
  version: RefObject<string | undefined>;
  isUnsaved: boolean;
  /** Shows a stored version in place of the one on the page. */
  show: (figure: SavedFigure) => void;
}

/**
 * Shows a version that another tab or another computer saved, as long as nothing here is unsaved.
 * Returns a function that gives the time of such a version, so that a save does not replace it without a question.
 */
export function useNewerFigure({ figureId, version, isUnsaved, show }: OpenFigure): () => Promise<string | null> {
  const hasOwnChanges = useRef(isUnsaved);
  useEffect(() => { hasOwnChanges.current = isUnsaved; }, [isUnsaved]);

  const findNewer = useCallback(async () => {
    if (!figureId || version.current === undefined) return null;
    const time = await getFigureTime(figureId);
    return time && time > version.current ? time : null;
  }, [figureId, version]);

  useEffect(() => {
    let isLeft = false;
    const refresh = async () => {
      if (document.visibilityState !== 'visible' || hasOwnChanges.current) return;
      const newer = figureId && (await findNewer()) ? await getFigureById(figureId) : null;
      // The user can have changed something while the server answered.
      if (newer && !isLeft && !hasOwnChanges.current) show(newer);
    };
    const readTab = ({ key }: StorageEvent) => { if (key === figureCopies.key) refresh(); };
    window.addEventListener('storage', readTab);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      isLeft = true;
      window.removeEventListener('storage', readTab);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [figureId, findNewer, show]);

  return findNewer;
}
