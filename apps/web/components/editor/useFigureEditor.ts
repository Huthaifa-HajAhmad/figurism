import { useMemo, useState } from 'react';
import type { TestChoice } from '@/lib/charts/suggest-test';
import { readDraft, removeDraft, writeDraft } from '@/lib/figures/drafts';
import { createFigureId, saveFigure, type SaveResult } from '@/lib/figures/storage';
import type { EditorStyles, FigureAnnotation, SavedFigure } from '@/lib/figures/types';
import { chosenTypesOf } from '@/lib/parser/chosen-types';
import { isSampleFile } from '@/lib/sample-data/samples';
import { completeMappings } from '@/lib/templates/column-matching';
import { ForgottenError } from '@/lib/storage/synced-list';
import { TemplateRegistry } from '@/lib/templates/registry';
import { readRemembered, recallColumns } from '@/lib/templates/remembered-columns';
import { chooseColumn } from '@/lib/templates/slots';
import { useDataStore } from '@/stores/data-store';
import { axisOfSlot } from '@/lib/charts/chart-kind';
import { moveNames, type NameMove } from './name-moves';
import { useChartData } from './useChartData';
import { useCloseWarning } from './useCloseWarning';
import { useColumnMemory } from './useColumnMemory';
import { useDraft } from './useDraft';
import { useOpenMark } from '@/components/workspace/useOpenMark';
import { useFigureHistory, type ChangeFigure, type Figure } from './useFigureHistory';
import { useNewerFigure } from './useNewerFigure';
import { useOpenedFigure } from './useOpenedFigure';
import { useUndoKeys } from './useUndoKeys';

const X_RESET = { xMin: undefined, xMax: undefined, xScale: undefined };
const Y_RESET = { yMin: undefined, yMax: undefined, yScale: undefined };
/** The limits of an axis fit only to the numbers of one column. */
const resetAxis = (axis?: 'x' | 'y') => (axis ? { x: X_RESET, y: Y_RESET }[axis] : {});

/** Whether lower scores mean the event depends on the score. */
const resetDirection = (slot: string) => (slot === 'score' || slot === 'outcome' ? { lowerScoreIsEvent: undefined } : {});

/** A column of the chart holds its groups or values, and not the subjects of a paired test. */
const resetSubject = ({ testSubject }: EditorStyles, column: string) => (testSubject === column ? { testSubject: undefined } : {});

/** What a new chart type resets. "x" means something else in every chart, and annotations describe the old one. */
const changeType = (chartType: string, columnMappings: Figure['columnMappings']) => ({ styles }: Figure): Partial<Figure> => ({
  chartType,
  columnMappings,
  annotations: [],
  styles: {
    ...styles, ...X_RESET, ...Y_RESET, nameOrder: undefined,
    xAxisTitle: '', yAxisTitle: '', thresholdX: undefined, thresholdY: undefined, showThresholds: undefined, nameOffsets: undefined,
    groupTest: undefined, testSubject: undefined, pCorrection: undefined,
    lowerScoreIsEvent: undefined,
  },
});

/** The ways to change a figure. Each one is a step that the user can undo. */
const createActions = (change: ChangeFigure) => ({
  setFigureTitle: (title: string) => change(() => ({ title })),
  setJournalPreset: (journalPreset: string) => change(() => ({ journalPreset })),
  setColumnMapping: (slot: string, column: string) =>
    change(({ chartType, columnMappings, styles }) => ({
      columnMappings: chooseColumn(TemplateRegistry.getById(chartType), columnMappings, slot, column),
      styles: {
        ...styles, ...resetAxis(axisOfSlot(slot)), ...resetDirection(slot), ...resetSubject(styles, column),
        nameOrder: { ...styles.nameOrder, [slot]: [] },
      },
    })),
  changeChartType: (chartType: string) => {
    const template = TemplateRegistry.getById(chartType);
    const columns = useDataStore.getState().parsedData?.columns;
    change(changeType(chartType, template && columns ? recallColumns(template, columns, readRemembered()) : {}));
  },
  updateStyles: (changes: EditorStyles, movement?: string) =>
    change(({ styles }) => {
      const settings = Object.keys(changes) as (keyof EditorStyles)[];
      return settings.every((key) => styles[key] === changes[key]) ? {} : { styles: { ...styles, ...changes } };
    }, `styles: ${Object.keys(changes)}`, movement),
  moveNames: (moves: NameMove[], movement?: string) => change((figure) => moveNames(figure, moves), movement && 'names', movement),
  addAnnotations: (added: FigureAnnotation[]) => change(({ annotations }) => ({ annotations: [...annotations, ...added] })),
  /** The test and its bracket are one step, so that one undo takes both back. */
  acceptTest: ({ test, subjectColumn }: TestChoice, added: FigureAnnotation[]) =>
    change(({ styles, annotations }) => ({ styles: { ...styles, groupTest: test, testSubject: subjectColumn }, annotations: [...annotations, ...added] })),
  /** An answered suggestion does not come back, and one undo takes back the answer together with its settings. */
  answerSuggestion: (id: string, accepted?: EditorStyles) =>
    change(({ styles }) => ({ styles: { ...styles, ...accepted, dismissedSuggestions: [...(styles.dismissedSuggestions ?? []), id] } })),
  removeAnnotation: (id: string) =>
    change(({ annotations }) => ({ annotations: annotations.filter((item) => item.id !== id) })),
  clearAnnotations: () => change(() => ({ annotations: [] })),
});

const KEPT_ELSEWHERE = 'Another tab or computer saved this figure at the same moment. Your changes are still here, but not saved. Save again to replace that version.';

/**
 * The draft makes room first, because the storage of a browser is small. It comes back when saving fails, unless there is a newer one.
 * "known" is the time of a version that this one replaces. The clock of another computer can be ahead, and the version with the later time stays.
 */
async function saveInPlaceOfDraft(snapshot: SavedFigure, known: string | undefined): Promise<SaveResult> {
  const draft = readDraft(snapshot.id);
  // A later draft holds changes that the user made after the click on "Save".
  if (draft && draft.updatedAt <= snapshot.updatedAt) removeDraft(snapshot.id);
  const updatedAt = known && known > snapshot.updatedAt ? known : snapshot.updatedAt;
  return saveFigure({ ...snapshot, updatedAt }).then((result) => {
    if (result.figure.updatedAt > result.version) throw new Error(KEPT_ELSEWHERE);
    return result;
  }).catch((err) => {
    // A draft of an account that signed out must not come back.
    if (!(err instanceof ForgottenError) && !readDraft(snapshot.id)) writeDraft({ ...snapshot, owner: draft?.owner });
    throw err;
  });
}

const CHANGED_ELSEWHERE = 'This figure was saved in another tab or on another computer after you opened it. '
  + 'Replace that version with yours? If you cancel, your changes stay in this browser as unsaved changes.';

/** The columns for the roles of the chart: the choices of the user, completed with suggestions. */
function useMappings(chartType: string, columns: ReturnType<typeof useChartData>['columns'], chosen: Figure['columnMappings']) {
  const template = TemplateRegistry.getById(chartType);
  const mappings = useMemo(() => (template ? completeMappings(template, columns, chosen) : chosen), [template, columns, chosen]);
  return { template, mappings };
}

export type FigureEditor = ReturnType<typeof useFigureEditor>;

/**
 * Everything that belongs to the figure itself, and the ways to change it.
 * How the page shows the figure (zoom, open tab) is kept elsewhere.
 */
export function useFigureEditor(openedId?: string, plannedId?: string) {
  const parsedData = useDataStore((state) => state.parsedData);
  const isPersonalDataReviewed = useDataStore((state) => !state.piiScanResult?.matches.length);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const { figure, change, replace, removeValues, undo, redo, canUndo, canRedo } = useFigureHistory();
  const [figureId, setFigureId] = useState(openedId);
  const [newId] = useState(() => plannedId ?? createFigureId());
  useOpenMark(figureId ?? newId);
  const content = { figure, parsedData };
  const { status, isChanged, isFromDraft, openedDraft, discardDraft, markAsSaved, version, showSaved } = useOpenedFigure(openedId, content, replace);
  useUndoKeys(undo, redo);

  const { title: figureTitle, chartType, journalPreset, columnMappings, styles, annotations } = figure;
  const { records: data, headers, rows, columns, isExample } = useChartData(parsedData, chartType);
  // Also a table that was never saved would be lost.
  const isUnsaved = isChanged || (!figureId && !isExample);
  useCloseWarning(isUnsaved);
  const findNewer = useNewerFigure({ figureId, version, isUnsaved, show: showSaved });
  const { template, mappings } = useMappings(chartType, columns, columnMappings);
  const actions = useMemo(() => createActions(change), [change]);

  const isOwnTable = !isExample && !isSampleFile(parsedData?.fileName);
  const memory = useColumnMemory({ template, columns, mappings, isOwnTable, isPersonalDataReviewed, setColumnMapping: actions.setColumnMapping });

  const createSnapshot = (zoom = 100): SavedFigure => {
    const now = new Date().toISOString();
    const { fileName, canvasData, isCut } = parsedData ?? {};
    return {
      id: figureId ?? newId, title: figureTitle || 'Untitled Figure', templateId: chartType, journalPreset, createdAt: now, updatedAt: now,
      dataSnapshot: { headers, rows, fileName, canvasData, isPersonalDataReviewed, isExample, isCut, chosenTypes: chosenTypesOf(columns) },
      editorState: { columnMappings: mappings, styles, annotations, zoom },
    };
  };
  const draft = useDraft({ content, isUnsaved, isFromDraft, isNew: figureId === undefined, createSnapshot });

  /** Returns where the figure was saved, or null when the user kept the version of another tab or computer. */
  const save = async (zoom: number): Promise<SaveResult['place'] | null> => {
    draft.keepWaiting();
    const snapshot = createSnapshot(zoom);
    const newer = await findNewer();
    if (newer && !window.confirm(CHANGED_ELSEWHERE)) return null;
    const { figure: saved, place } = await saveInPlaceOfDraft(snapshot, newer ?? version.current).catch((err) => {
      draft.markAsKept(snapshot.id);
      throw err;
    });
    markAsSaved(content, saved.updatedAt);
    memory.keepColumnNames();
    setFigureId(saved.id);
    if (!window.location.pathname.includes(saved.id)) window.history.pushState(null, '', `/editor/${saved.id}`);
    setIsReviewOpen(place === 'needs-review');
    return place;
  };

  return {
    /** Everything that undo can change. It is a new object after every change. */
    figure,
    figureTitle, chartType, journalPreset, styles, annotations, mappings,
    ...actions,
    ...memory,
    undo, redo, canUndo, canRedo,
    data, isExample, headers, fileName: isExample ? 'Example data' : parsedData?.fileName ?? 'Pasted data', template, canvasData: parsedData?.canvasData, isCut: parsedData?.isCut,
    figureId, status, save,
    isUnsaved, isDraftKept: draft.isKept, openedDraft, discardDraft,
    isReviewOpen, closeReview: () => setIsReviewOpen(false), removeValues,
  };
}
