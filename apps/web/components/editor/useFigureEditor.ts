import { useEffect, useMemo, useState } from 'react';
import { getFigureById, saveFigure } from '@/lib/figures/storage';
import type { EditorStyles, FigureAnnotation, FigureDataSnapshot, SavedFigure } from '@/lib/figures/types';
import { inferColumnTypes } from '@/lib/parser/column-inference';
import type { ParsedData } from '@/lib/parser/types';
import { completeMappings } from '@/lib/templates/column-matching';
import { TemplateRegistry } from '@/lib/templates/registry';
import { useDataStore } from '@/stores/data-store';
import { DEFAULT_STYLES } from './default-styles';
import { moveNames, type NameMove } from './name-moves';
import { useChartData } from './useChartData';
import { useFigureHistory, type ChangeFigure, type Figure } from './useFigureHistory';
import { useUndoKeys } from './useUndoKeys';

const createFigureId = () => `fig_${Math.random().toString(36).substring(2, 9)}_${Date.now().toString(36)}`;

function toParsedData({ headers, rows, fileName, canvasData, isPersonalDataReviewed }: FigureDataSnapshot): ParsedData {
  return {
    headers,
    rows,
    rowCount: rows.length,
    columns: inferColumnTypes(headers, rows),
    fileName,
    parseErrors: [],
    canvasData,
    isPersonalDataReviewed,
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

/** Loads the saved figure of the page address. Returns true when there is no such figure. */
function useSavedFigure(openedId: string | undefined, replace: (figure: Figure) => void): boolean {
  const { loadData, resetData } = useDataStore.getState();
  const [isMissing, setIsMissing] = useState(false);

  // The effect depends on the address only: saving a new figure also gives it an id,
  // and loading it again at that moment would undo changes that the user makes in the meantime.
  useEffect(() => {
    if (!openedId) return;
    getFigureById(openedId).then((saved) => {
      if (!saved) {
        setIsMissing(true);
        return;
      }
      replace(toFigure(saved));
      // Without a table, the editor shows the example data again and says so.
      if (saved.dataSnapshot.isExample) resetData();
      else loadData(toParsedData(saved.dataSnapshot));
    });
  }, [openedId, replace, loadData, resetData]);

  return isMissing;
}

/** What a new chart type resets. "x" means something else in every chart, and annotations describe the old one. */
const changeType = (chartType: string) => ({ styles }: Figure): Partial<Figure> => ({
  chartType,
  columnMappings: {},
  annotations: [],
  styles: {
    ...styles, xAxisTitle: '', yAxisTitle: '', thresholdX: undefined, thresholdY: undefined, showThresholds: undefined, nameOffsets: undefined,
  },
});

/** The ways to change a figure. Each one is a step that the user can undo. */
const createActions = (change: ChangeFigure) => ({
  setFigureTitle: (title: string) => change(() => ({ title })),
  setJournalPreset: (journalPreset: string) => change(() => ({ journalPreset })),
  setColumnMapping: (slot: string, column: string) =>
    change(({ columnMappings }) => ({ columnMappings: { ...columnMappings, [slot]: column } })),
  changeChartType: (chartType: string) => change(changeType(chartType)),
  updateStyles: (changes: EditorStyles, movement?: string) =>
    change(({ styles }) => {
      const settings = Object.keys(changes) as (keyof EditorStyles)[];
      return settings.every((key) => styles[key] === changes[key]) ? {} : { styles: { ...styles, ...changes } };
    }, `styles: ${Object.keys(changes)}`, movement),
  moveNames: (moves: NameMove[], movement?: string) => change((figure) => moveNames(figure, moves), movement && 'names', movement),
  addAnnotations: (added: FigureAnnotation[]) => change(({ annotations }) => ({ annotations: [...annotations, ...added] })),
  removeAnnotation: (id: string) =>
    change(({ annotations }) => ({ annotations: annotations.filter((item) => item.id !== id) })),
  clearAnnotations: () => change(() => ({ annotations: [] })),
});

/** Gives the figure an id and an address when it is saved, and asks for a decision about personal data when one is needed. */
function useSaving(openedId: string | undefined, store: (id: string, zoom: number) => ReturnType<typeof saveFigure>) {
  const [figureId, setFigureId] = useState(openedId);
  const [isReviewOpen, setIsReviewOpen] = useState(false);

  const save = async (zoom: number) => {
    const { figure, place } = await store(figureId || createFigureId(), zoom);
    setFigureId(figure.id);
    if (!window.location.pathname.includes(figure.id)) window.history.pushState(null, '', `/editor/${figure.id}`);
    setIsReviewOpen(place === 'needs-review');
    return place;
  };

  return { figureId, save, isReviewOpen, closeReview: () => setIsReviewOpen(false) };
}

export type FigureEditor = ReturnType<typeof useFigureEditor>;

/**
 * Everything that belongs to the figure itself, and the ways to change it.
 * How the page shows the figure (zoom, open tab) is kept elsewhere.
 */
export function useFigureEditor(openedId?: string) {
  const parsedData = useDataStore((state) => state.parsedData);
  const isPersonalDataReviewed = useDataStore((state) => !state.piiScanResult?.matches.length);
  const { figure, change, replace, removeValues, undo, redo, canUndo, canRedo, markAsStored, isChanged } = useFigureHistory();
  const isMissing = useSavedFigure(openedId, replace);
  useUndoKeys(undo, redo);

  const { title: figureTitle, chartType, journalPreset, columnMappings, styles, annotations } = figure;
  const { records: data, headers, rows, columns, isExample } = useChartData(parsedData, chartType);
  const template = TemplateRegistry.getById(chartType);
  const mappings = useMemo(
    () => (template ? completeMappings(template, columns, columnMappings) : columnMappings),
    [template, columns, columnMappings]
  );
  const actions = useMemo(() => createActions(change), [change]);

  const saving = useSaving(openedId, async (id, zoom) => {
    const now = new Date().toISOString();
    const saved = await saveFigure({
      id,
      title: figureTitle || 'Untitled Figure',
      templateId: chartType,
      journalPreset,
      createdAt: now,
      updatedAt: now,
      dataSnapshot: {
        headers, rows, fileName: parsedData?.fileName, canvasData: parsedData?.canvasData, isPersonalDataReviewed, isExample,
      },
      editorState: { columnMappings: mappings, styles, annotations, zoom },
    });
    markAsStored(figure);
    return saved;
  });

  return {
    /** Everything that undo can change. It is a new object after every change. */
    figure,
    figureTitle, chartType, journalPreset, styles, annotations, mappings,
    ...actions,
    undo, redo, canUndo, canRedo,
    data, isExample, headers, fileName: isExample ? 'Example data' : parsedData?.fileName ?? 'Pasted data', template, canvasData: parsedData?.canvasData,
    ...saving, isMissing,
    /** Leaving the page now would lose work: a change, or a table that was never saved. */
    isUnsaved: isChanged || (!saving.figureId && !isExample),
    removeValues,
  };
}
