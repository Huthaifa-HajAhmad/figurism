import { useCallback, useEffect, useState } from 'react';
import { getOwnDraft, removeDraft } from '@/lib/figures/drafts';
import { getFigureById } from '@/lib/figures/storage';
import type { FigureDataSnapshot, SavedFigure } from '@/lib/figures/types';
import { inferColumnTypes } from '@/lib/parser/column-inference';
import type { ParsedData } from '@/lib/parser/types';
import { useDataStore } from '@/stores/data-store';
import { DEFAULT_STYLES } from './default-styles';
import type { Figure } from './useFigureHistory';

/** The parts that a saved figure consists of. Each change makes a new object, so "===" finds unsaved changes. */
export interface FigureContent {
  figure: Figure;
  parsedData: ParsedData | null;
}

export function toParsedData({ headers, rows, fileName, canvasData, isPersonalDataReviewed, isCut }: FigureDataSnapshot): ParsedData {
  return {
    headers,
    rows,
    rowCount: rows.length,
    columns: inferColumnTypes(headers, rows),
    fileName,
    parseErrors: [],
    canvasData,
    isPersonalDataReviewed,
    isCut,
  };
}

function toFigure({ title, templateId, journalPreset, editorState }: SavedFigure): Figure {
  return {
    title,
    chartType: templateId,
    journalPreset,
    columnMappings: editorState.columnMappings ?? {},
    styles: { ...DEFAULT_STYLES, ...editorState.styles },
    annotations: editorState.annotations ?? [],
  };
}

/** Puts the table of a figure into the data store. Without a table, the editor shows the example data again and says so. */
function loadTable({ dataSnapshot }: SavedFigure): ParsedData | null {
  const { loadData, resetData } = useDataStore.getState();
  if (dataSnapshot.isExample) resetData();
  else loadData(toParsedData(dataSnapshot));
  return useDataStore.getState().parsedData;
}

/** Unsaved changes that are shown in place of a saved figure. */
export interface OpenedDraft {
  changedAt: string;
  saved: SavedFigure;
}

/** Loads the figure of the page address, and knows whether the content on the page is saved. */
export function useOpenedFigure(openedId: string | undefined, content: FigureContent, replace: (figure: Figure) => void) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing'>(openedId ? 'loading' : 'ready');
  /** Null when no content of this figure was ever saved. A new figure starts without changes. */
  const [savedContent, setSavedContent] = useState<FigureContent | null>(content);
  /** The content that came from a draft, so it is stored already. */
  const [draftContent, setDraftContent] = useState<FigureContent | null>(null);
  const [openedDraft, setOpenedDraft] = useState<OpenedDraft | null>(null);

  const show = useCallback((source: SavedFigure): FigureContent => {
    const figure = toFigure(source);
    replace(figure);
    return { figure, parsedData: loadTable(source) };
  }, [replace]);

  // The effect depends on the address only: a new figure also gets an id while the user works on it,
  // and loading it again at that moment would undo changes that the user makes in the meantime.
  useEffect(() => {
    if (!openedId) return;
    let isLeft = false;
    Promise.all([getFigureById(openedId), getOwnDraft(openedId)]).then(([saved, draft]) => {
      if (isLeft) return;
      const source = draft ?? saved;
      setStatus(source ? 'ready' : 'missing');
      if (!source) return;
      const shown = show(source);
      setSavedContent(draft ? null : shown);
      setDraftContent(draft ? shown : null);
      setOpenedDraft(draft && saved ? { changedAt: draft.updatedAt, saved } : null);
    });
    return () => { isLeft = true; };
  }, [openedId, show]);

  const discardDraft = () => {
    if (!openedDraft) return;
    removeDraft(openedDraft.saved.id);
    setSavedContent(show(openedDraft.saved));
    setOpenedDraft(null);
  };
  const markAsSaved = (saved: FigureContent) => {
    setSavedContent(saved);
    setOpenedDraft(null);
  };

  const isSame = (other: FigureContent | null) => content.figure === other?.figure && content.parsedData === other.parsedData;
  return {
    status, isChanged: status === 'ready' && !isSame(savedContent), isFromDraft: isSame(draftContent), openedDraft, discardDraft, markAsSaved,
  };
}
