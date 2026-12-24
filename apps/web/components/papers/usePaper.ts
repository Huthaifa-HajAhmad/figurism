import { useCallback, useEffect, useRef, useState } from 'react';
import { record, redo, startHistory, undo, type History } from '@/components/editor/figure-history';
import type { Paper } from '@/lib/papers/paper';
import { getPaper, savePaper } from '@/lib/papers/storage';
import type { SavePlace } from '@/lib/storage/synced-list';

/** After the last change, the paper waits this long before it is saved, so that typing does not save every letter. In milliseconds. */
export const SAVE_PAUSE = 500;

export type SaveState = 'saving' | 'failed' | SavePlace | null;

/** Saves the paper after every change. */
function useAutosave(paper: Paper | null, loaded: Paper | null) {
  const [state, setState] = useState<SaveState>(null);
  const stored = useRef<Paper | null>(null);
  const newest = useRef<Paper | null>(null);
  // The effects run in this order: first the newest paper is known, then the page can be left.
  useEffect(() => { stored.current = loaded; }, [loaded]);
  useEffect(() => { newest.current = paper; }, [paper]);

  const store = useCallback(async () => {
    const next = newest.current;
    if (!next || next === stored.current) return;
    stored.current = next;
    setState('saving');
    setState(await savePaper(next).then(({ place }) => place, () => 'failed' as const));
  }, []);

  const isSaving = state === 'saving';
  useEffect(() => {
    // One save after the other: an older version must not reach the server after a newer one.
    if (isSaving || paper === stored.current) return;
    const timer = setTimeout(store, SAVE_PAUSE);
    return () => clearTimeout(timer);
  }, [paper, isSaving, store]);

  // The page can close, or show another part of the app, before the pause is over.
  useEffect(() => {
    window.addEventListener('pagehide', store);
    return () => {
      window.removeEventListener('pagehide', store);
      store();
    };
  }, [store]);

  return state;
}

export type ChangePaper = (edit: (paper: Paper) => Partial<Paper>, group?: string) => void;

/** One paper with its undo steps. It saves itself. Without an id, there is no paper. */
export function usePaper(paperId: string | undefined) {
  const [history, setHistory] = useState<History<Paper> | null>(null);
  const [loaded, setLoaded] = useState<Paper | null>(null);
  const [isMissing, setIsMissing] = useState(false);

  useEffect(() => {
    if (!paperId) return;
    let isCurrent = true;
    getPaper(paperId).then((paper) => {
      if (!isCurrent) return;
      setIsMissing(!paper);
      setLoaded(paper);
      setHistory(paper && startHistory(paper));
    });
    return () => { isCurrent = false; };
  }, [paperId]);

  const paper = history?.present ?? null;
  const saveState = useAutosave(paper, loaded);

  /** "group" names the setting that changes, so that one movement of a slider is one step. */
  const change: ChangePaper = useCallback((edit, group) => {
    const time = Date.now();
    setHistory((current) => current && record(current, edit(current.present), { time, group }));
  }, []);

  return {
    paper: paper?.id === paperId ? paper : null,
    isMissing,
    saveState,
    change,
    undo: useCallback(() => setHistory((current) => current && undo(current)), []),
    redo: useCallback(() => setHistory((current) => current && redo(current)), []),
    canUndo: Boolean(history?.past.length),
    canRedo: Boolean(history?.future.length),
  };
}

export type PaperEditor = ReturnType<typeof usePaper>;
