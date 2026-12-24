import { useMemo, useState } from 'react';
import { readDraft, removeDraft, writeDraft } from '@/lib/figures/drafts';
import { saveFigure, type SaveResult } from '@/lib/figures/storage';
import type { EditorStyles, FigureAnnotation, SavedFigure } from '@/lib/figures/types';
import { completeMappings } from '@/lib/templates/column-matching';
import { TemplateRegistry } from '@/lib/templates/registry';
import { useDataStore } from '@/stores/data-store';
import { useChartData } from './useChartData';
import { useDraft } from './useDraft';
import { useFigureHistory, type ChangeFigure, type Figure } from './useFigureHistory';
import { useLeaveWarning } from './useLeaveWarning';
import { useOpenedFigure } from './useOpenedFigure';
import { useUndoKeys } from './useUndoKeys';

const createFigureId = () => `fig_${Math.random().toString(36).substring(2, 9)}_${Date.now().toString(36)}`;

/** What a new chart type resets. "x" means something else in every chart, and annotations describe the old one. */
const changeType = (chartType: string) => ({ styles }: Figure): Partial<Figure> => ({
  chartType,
  columnMappings: {},
  annotations: [],
  styles: {
    ...styles, xMin: undefined, xMax: undefined, xScale: undefined, yMin: undefined, yMax: undefined, yScale: undefined, nameOrder: undefined,
    xAxisTitle: '', yAxisTitle: '', thresholdX: undefined, thresholdY: undefined, showThresholds: undefined,
  },
});

/** The ways to change a figure. Each one is a step that the user can undo. */
const createActions = (change: ChangeFigure) => ({
  setFigureTitle: (title: string) => change(() => ({ title })),
  setJournalPreset: (journalPreset: string) => change(() => ({ journalPreset })),
  setColumnMapping: (slot: string, column: string) =>
    change(({ columnMappings }) => ({ columnMappings: { ...columnMappings, [slot]: column } })),
  changeChartType: (chartType: string) => change(changeType(chartType)),
  updateStyles: (changes: EditorStyles) =>
    change(({ styles }) => {
      const settings = Object.keys(changes) as (keyof EditorStyles)[];
      return settings.every((key) => styles[key] === changes[key]) ? {} : { styles: { ...styles, ...changes } };
    }, `styles: ${Object.keys(changes)}`),
  addAnnotations: (added: FigureAnnotation[]) => change(({ annotations }) => ({ annotations: [...annotations, ...added] })),
  removeAnnotation: (id: string) =>
    change(({ annotations }) => ({ annotations: annotations.filter((item) => item.id !== id) })),
  clearAnnotations: () => change(() => ({ annotations: [] })),
});

/** The draft makes room first, because the storage of a browser is small. It comes back when saving fails, unless there is a newer one. */
async function saveInPlaceOfDraft(snapshot: SavedFigure): Promise<SaveResult> {
  const draft = readDraft(snapshot.id);
  removeDraft(snapshot.id);
  return saveFigure(snapshot).catch((err) => {
    if (!readDraft(snapshot.id)) writeDraft({ ...snapshot, owner: draft?.owner });
    throw err;
  });
}

export type FigureEditor = ReturnType<typeof useFigureEditor>;

/**
 * Everything that belongs to the figure itself, and the ways to change it.
 * How the page shows the figure (zoom, open tab) is kept elsewhere.
 */
export function useFigureEditor(openedId?: string) {
  const parsedData = useDataStore((state) => state.parsedData);
  const isPersonalDataReviewed = useDataStore((state) => !state.piiScanResult?.matches.length);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const { figure, change, replace, removeValues, undo, redo, canUndo, canRedo } = useFigureHistory();
  const [figureId, setFigureId] = useState(openedId);
  const [newId] = useState(createFigureId);
  const content = { figure, parsedData };
  const { status, isUnsaved, isFromDraft, openedDraft, discardDraft, markAsSaved } = useOpenedFigure(openedId, content, replace);
  useUndoKeys(undo, redo);
  useLeaveWarning(isUnsaved);

  const { title: figureTitle, chartType, journalPreset, columnMappings, styles, annotations } = figure;
  const { records: data, headers, rows, columns, isExample } = useChartData(parsedData, chartType);
  const template = TemplateRegistry.getById(chartType);
  const mappings = useMemo(
    () => (template ? completeMappings(template, columns, columnMappings) : columnMappings),
    [template, columns, columnMappings]
  );
  const actions = useMemo(() => createActions(change), [change]);

  const createSnapshot = (zoom = 100): SavedFigure => {
    const now = new Date().toISOString();
    const { fileName, canvasData, isCut } = parsedData ?? {};
    return {
      id: figureId ?? newId, title: figureTitle || 'Untitled Figure', templateId: chartType, journalPreset, createdAt: now, updatedAt: now,
      dataSnapshot: { headers, rows, fileName, canvasData, isPersonalDataReviewed, isExample, isCut },
      editorState: { columnMappings: mappings, styles, annotations, zoom },
    };
  };
  const draft = useDraft({ content, isUnsaved, isFromDraft, isNew: figureId === undefined, createSnapshot });

  const save = async (zoom: number) => {
    draft.skipWaiting();
    const { figure: saved, place } = await saveInPlaceOfDraft(createSnapshot(zoom));
    markAsSaved(content);
    setFigureId(saved.id);
    if (!window.location.pathname.includes(saved.id)) window.history.pushState(null, '', `/editor/${saved.id}`);
    setIsReviewOpen(place === 'needs-review');
    return place;
  };

  return {
    figureTitle, chartType, journalPreset, styles, annotations, mappings,
    ...actions,
    undo, redo, canUndo, canRedo,
    data, isExample, headers, template, canvasData: parsedData?.canvasData, isCut: parsedData?.isCut,
    figureId, status, save,
    isUnsaved, isDraftKept: draft.isKept, openedDraft, discardDraft,
    isReviewOpen, closeReview: () => setIsReviewOpen(false), removeValues,
  };
}
