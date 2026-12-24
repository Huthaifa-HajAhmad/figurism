import { useEffect, useRef, useState } from 'react';
import { getUserId } from '@/lib/storage/current-user';
import { removeDraft, writeDraft } from '@/lib/figures/drafts';
import type { SavedFigure } from '@/lib/figures/types';
import type { FigureContent } from './useOpenedFigure';

/** Long enough to write one movement of a slider only once. */
const PAUSE = 500;

/**
 * Keeps unsaved work in this browser while the user edits, and forgets it when nothing is unsaved any more.
 * Returns false when the browser has no space for it.
 */
export function useDraft(isUnsaved: boolean, { figure, parsedData }: FigureContent, createSnapshot: () => SavedFigure): boolean {
  const [isKept, setIsKept] = useState(true);
  const latest = useRef(createSnapshot);
  /** Writes the change that still waits. It is null when everything is written. */
  const writeNow = useRef<(() => void) | null>(null);
  const writtenId = useRef<string | null>(null);

  useEffect(() => { latest.current = createSnapshot; });
  // Asked once at the start, so that a draft gets its owner also when the computer is offline later.
  useEffect(() => { getUserId(); }, []);

  useEffect(() => {
    if (!isUnsaved) {
      writeNow.current = null;
      if (writtenId.current) removeDraft(writtenId.current);
      writtenId.current = null;
      setIsKept(true);
      return;
    }
    const write = () => {
      const snapshot = latest.current();
      // With this address, a reload of the page brings the work back.
      if (!window.location.pathname.includes(snapshot.id)) window.history.replaceState(null, '', `/editor/${snapshot.id}`);
      writeNow.current = null;
      writtenId.current = snapshot.id;
      setIsKept(writeDraft(snapshot));
    };
    writeNow.current = write;
    const timer = setTimeout(write, PAUSE);
    return () => clearTimeout(timer);
  }, [isUnsaved, figure, parsedData]);

  useEffect(() => {
    const finish = () => writeNow.current?.();
    window.addEventListener('pagehide', finish);
    return () => {
      window.removeEventListener('pagehide', finish);
      finish();
    };
  }, []);

  return isKept;
}
