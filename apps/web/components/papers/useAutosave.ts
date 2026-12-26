import { useCallback, useEffect, useRef, useState } from 'react';
import { FORGET_WORK, KEEP_WORK_NOW } from '@/lib/figures/account-work';
import type { Paper } from '@/lib/papers/paper';
import { isWaitingForUpload, savePaper } from '@/lib/papers/storage';
import type { SavePlace } from '@/lib/storage/synced-list';

/** After the last change, the paper waits this long before it is saved, so that typing does not save every letter. In milliseconds. */
const SAVE_PAUSE = 500;

export type SaveState = 'saving' | 'failed' | SavePlace | null;

/** The page can close, show another part of the app, or lose its user before the pause is over. */
function useBeforeLeaving(store: () => void, forget: () => void) {
  useEffect(() => {
    const events = [['pagehide', store], [KEEP_WORK_NOW, store], [FORGET_WORK, forget]] as const;
    for (const [name, react] of events) window.addEventListener(name, react);
    return () => {
      for (const [name, react] of events) window.removeEventListener(name, react);
      store();
    };
  }, [store, forget]);
}

/** Saves the paper after every change. */
export function useAutosave(paper: Paper | null) {
  const [state, setState] = useState<SaveState>(null);
  const newest = useRef<Paper | null>(null);
  const stored = useRef<Paper | null>(null);
  /** The paper of the last attempt. When it failed, only a new change or leaving the page tries again. */
  const tried = useRef<Paper | null>(null);
  /** The time of the version on the page. A later one in the storage means that somebody else wrote it. */
  const version = useRef<string | undefined>(undefined);
  useEffect(() => { newest.current = paper; }, [paper]);

  const store = useCallback(async () => {
    const next = newest.current;
    if (!next || next === stored.current) return;
    stored.current = tried.current = next;
    setState('saving');
    const result = await savePaper(next).catch(() => null);
    // Another paper can be open by now, and the answer says nothing about it.
    if (stored.current === next) {
      if (result) version.current = result.version;
      else stored.current = null;
      setState(result?.place ?? 'failed');
    }
  }, []);

  const isSaving = state === 'saving';
  useEffect(() => {
    if (isSaving || paper === stored.current || paper === tried.current) return;
    const timer = setTimeout(store, SAVE_PAUSE);
    return () => clearTimeout(timer);
  }, [paper, isSaving, store]);

  useBeforeLeaving(store, useCallback(() => { newest.current = null; }, []));

  return {
    state,
    /**
     * Call it with every paper that comes from the storage. When the user opens a paper that the server never got, it is sent now.
     * A copy from another tab is not: the other tab sends it, and two tabs would else save each other's copy again and again.
     */
    start: useCallback((opened: Paper | null, from: 'opening' | 'elsewhere') => {
      store();
      newest.current = opened;
      stored.current = opened && from === 'opening' && isWaitingForUpload(opened) ? null : opened;
      version.current = opened?.updatedAt;
      if (from === 'opening') setState(null);
    }, [store]),
    /**
     * True for a newer version that somebody else stored, while nothing here waits to be saved.
     * An older one is a slow answer to a question from before the last change.
     */
    isFromElsewhere: useCallback((other: Paper) => {
      const isAtRest = newest.current === stored.current && !isSaving;
      return isAtRest && other.updatedAt > (version.current ?? '');
    }, [isSaving]),
  };
}
