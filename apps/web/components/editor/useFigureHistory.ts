import { useCallback, useState } from 'react';
import type { EditorStyles, FigureAnnotation } from '@/lib/figures/types';
import { removeNames, replaceInAnnotations, type ReplacedValues } from '@/lib/pii/replaced-values';
import { useTemplateStore } from '@/stores/template-store';
import { isWide } from './chart-kind';
import { DEFAULT_STYLES } from './default-styles';
import { changeAllSteps, record, redo, startHistory, undo } from './figure-history';

/** Everything of a figure that the user can change and undo. The table is not part of it. */
export interface Figure {
  title: string;
  chartType: string;
  journalPreset: string;
  /** The choices of the user. completeMappings adds suggestions for the other roles. */
  columnMappings: Record<string, string>;
  styles: EditorStyles;
  annotations: FigureAnnotation[];
}

/** A new figure starts with the chart that the user picked in the template gallery. */
function createFigure(): Figure {
  const { selectedTemplateId, columnMappings, figureTitle } = useTemplateStore.getState();
  const chartType = selectedTemplateId || 'pedigree-tree';
  return {
    title: figureTitle,
    chartType,
    journalPreset: isWide(chartType) ? 'nature_genetics_2col' : 'ajhg',
    columnMappings,
    styles: DEFAULT_STYLES,
    annotations: [],
  };
}

export type ChangeFigure = (edit: (figure: Figure) => Partial<Figure>, group?: string, movement?: string) => void;

export function useFigureHistory() {
  const [history, setHistory] = useState(() => startHistory(createFigure()));
  const [stored, setStored] = useState(history.present);

  /** "group" names the setting that changes, so that one movement of a slider is one step. "movement" names one pull. */
  const change: ChangeFigure = useCallback((edit, group, movement) => {
    const time = Date.now();
    setHistory((current) => record(current, edit(current.present), { time, group, movement }));
  }, []);

  return {
    figure: history.present,
    change,
    /** Replaces the figure, for example with a saved one. The steps before it belong to another figure. */
    replace: useCallback((figure: Figure) => {
      setHistory(startHistory(figure));
      setStored(figure);
    }, []),
    /** Tells the history which figure was saved. Undo can lead back to it, and then nothing is left to save. */
    markAsStored: setStored,
    isChanged: history.present !== stored,
    /** Annotations and the places of names repeat values of the table. Values that were removed there must not stay in any step of the figure. */
    removeValues: useCallback((replaced: ReplacedValues) => setHistory((current) => changeAllSteps(current, (figure) => ({
      ...figure,
      annotations: replaceInAnnotations(figure.annotations, replaced),
      styles: { ...figure.styles, nameOffsets: removeNames(figure.styles.nameOffsets ?? {}, replaced) },
    }))), []),
    undo: useCallback(() => setHistory(undo), []),
    redo: useCallback(() => setHistory(redo), []),
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}
