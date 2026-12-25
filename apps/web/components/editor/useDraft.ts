import { useCallback, useEffect, useRef, useState } from 'react';
import { FORGET_WORK, KEEP_WORK_NOW } from '@/lib/figures/account-work';
import { claimDraft, readDraft, writeDraft } from '@/lib/figures/drafts';
import { tableIdOf } from '@/lib/figures/table-content';
import { keepTableFor } from '@/lib/figures/tables';
import { discardDraft, forgetTables } from '@/lib/figures/unused-tables';
import { getUserId } from '@/lib/storage/current-user';
import type { SavedFigure } from '@/lib/figures/types';
import type { FigureContent } from './useOpenedFigure';

/** Long enough to write one movement of a slider only once. */
const PAUSE = 500;
const NEW_FIGURE = '/editor';

interface DraftSource {
  content: FigureContent;
  isUnsaved: boolean;
  /** True when the content was just read from its draft. */
  isFromDraft: boolean;
  /** True when no version of the figure was ever saved. */
  isNew: boolean;
  createSnapshot: () => SavedFigure;
}

/** Keeps unsaved work in this browser while the user edits, and forgets it when nothing is unsaved any more. */
export function useDraft({ content: { figure, parsedData }, isUnsaved, isFromDraft, isNew, createSnapshot }: DraftSource) {
  const [isKept, setIsKept] = useState(true);
  const latest = useRef({ createSnapshot, isNew, isFromDraft, isUnsaved });
  /** Writes the change that still waits. It is null when everything is written. */
  const writeNow = useRef<(() => void) | null>(null);
  const writtenId = useRef<string | null>(null);
  useEffect(() => { latest.current = { createSnapshot, isNew, isFromDraft, isUnsaved }; });

  useEffect(() => {
    if (!isUnsaved) {
      writeNow.current = null;
      if (writtenId.current) void discardDraft(writtenId.current);
      if (writtenId.current && latest.current.isNew) window.history.replaceState(null, '', NEW_FIGURE);
      writtenId.current = null;
      setIsKept(true);
      return;
    }
    if (latest.current.isFromDraft && !writtenId.current) {
      writeNow.current = null; // It is stored already, with the right time.
      return;
    }
    const write = (hasTable = false) => {
      if (writeNow.current !== write) return;
      writeNow.current = null;
      const snapshot = latest.current.createSnapshot();
      // With this address, a reload of the page brings the work back.
      if (window.location.pathname === NEW_FIGURE) window.history.replaceState(null, '', `${NEW_FIGURE}/${snapshot.id}`);
      writtenId.current = snapshot.id;
      const before = readDraft(snapshot.id);
      setIsKept(writeDraft(snapshot, hasTable));
      // The table before can hold personal data that the user has just removed.
      if (before) void forgetTables([before.tableId]);
    };
    writeNow.current = write;
    const timer = setTimeout(async () => {
      const { dataSnapshot } = latest.current.createSnapshot();
      // With the table in its own place, the draft is small. When the browser refuses, the draft holds the table itself.
      await keepTableFor({ tableId: tableIdOf(dataSnapshot) }, dataSnapshot, write);
    }, PAUSE);
    return () => clearTimeout(timer);
  }, [isUnsaved, figure, parsedData]);

  useEffect(() => {
    const addOwner = () => {
      if (writtenId.current) claimDraft(writtenId.current);
    };
    // Asked at the start, so that a draft gets its owner also when the computer is offline later.
    getUserId().then(addOwner);
    const finish = () => writeNow.current?.();
    const finishWithOwner = () => { finish(); addOwner(); };
    const forget = () => { writeNow.current = null; };
    const events = [['pagehide', finish], [KEEP_WORK_NOW, finishWithOwner], [FORGET_WORK, forget]] as const;
    for (const [name, react] of events) window.addEventListener(name, react);
    return () => {
      for (const [name, react] of events) window.removeEventListener(name, react);
      finish();
    };
  }, []);

  /** Writes a change that still waits at once. */
  const keepWaiting = useCallback(() => { writeNow.current?.(); }, []);
  /** Saving failed, and the work was stored as a draft instead. The user can have taken the change back in the meantime. */
  const markAsKept = useCallback((id: string) => {
    if (latest.current.isUnsaved) writtenId.current = id;
    else void discardDraft(id);
  }, []);
  return { isKept, keepWaiting, markAsKept };
}
