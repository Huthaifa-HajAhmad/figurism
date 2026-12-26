import { useCallback, useEffect, useState } from 'react';
import { record, redo, startHistory, undo, type History } from '@/components/editor/figure-history';
import type { Paper } from '@/lib/papers/paper';
import { getPaper, paperCopies } from '@/lib/papers/storage';
import { useOpenMark } from '@/components/workspace/useOpenMark';
import { useAutosave } from './useAutosave';

export type ChangePaper = (edit: (paper: Paper) => Partial<Paper>, group?: string) => void;

/** Looks for changes from another tab at once, and for changes from another computer when the user comes back to this tab. */
function useChangesElsewhere(paperId: string | undefined, onFound: (paper: Paper | null) => void) {
  useEffect(() => {
    if (!paperId) return;
    const readTab = ({ key }: StorageEvent) => { if (key === paperCopies.key) onFound(paperCopies.find(paperId)); };
    const readServer = () => { if (document.visibilityState === 'visible') getPaper(paperId).then(onFound); };
    window.addEventListener('storage', readTab);
    document.addEventListener('visibilitychange', readServer);
    return () => {
      window.removeEventListener('storage', readTab);
      document.removeEventListener('visibilitychange', readServer);
    };
  }, [paperId, onFound]);
}

/** One paper with its undo steps. It saves itself. Without an id, there is no paper. */
export function usePaper(paperId: string | undefined) {
  useOpenMark(paperId);
  const [history, setHistory] = useState<History<Paper> | null>(null);
  const [isMissing, setIsMissing] = useState(false);
  const paper = history?.present ?? null;
  const { state, start, isFromElsewhere } = useAutosave(paper);

  const show = useCallback((stored: Paper | null, from: 'opening' | 'elsewhere') => {
    start(stored, from);
    setHistory(stored && startHistory(stored));
  }, [start]);

  useEffect(() => {
    if (!paperId) return;
    let isCurrent = true;
    getPaper(paperId).then((stored) => {
      if (!isCurrent) return;
      setIsMissing(!stored);
      show(stored, 'opening');
    });
    return () => { isCurrent = false; };
  }, [paperId, show]);

  useChangesElsewhere(paperId, useCallback((other) => {
    if (other && isFromElsewhere(other)) show(other, 'elsewhere');
  }, [isFromElsewhere, show]));

  /** "group" names the setting that changes, so that one movement of a slider is one step. */
  const change: ChangePaper = useCallback((edit, group) => {
    const time = Date.now();
    setHistory((current) => current && record(current, edit(current.present), { time, group }));
  }, []);

  /** Goes one step through the history, and returns the paper of that step. */
  const go = (step: typeof undo) => {
    const next = history && step(history);
    setHistory(next);
    return next?.present ?? null;
  };

  return {
    paper: paper?.id === paperId ? paper : null,
    isMissing,
    saveState: state,
    change,
    undo: () => go(undo),
    redo: () => go(redo),
    canUndo: Boolean(history?.past.length),
    canRedo: Boolean(history?.future.length),
  };
}

export type PaperEditor = ReturnType<typeof usePaper>;
