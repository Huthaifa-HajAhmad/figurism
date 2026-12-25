import { useCallback, useMemo, useState } from 'react';
import { findChartSvg } from '@/lib/export/svg-file';
import { pxToMm } from '@/lib/charts/resolve-dimensions';
import { isPedigree } from '@/lib/charts/chart-kind';
import { JOURNAL_PRESETS } from './journal-presets';
import type { DrawnChart } from './useEditorPage';
import type { FigureEditor } from './useFigureEditor';
import { checkFigure, type FixAction, type FixTools } from '@/components/fixes/checks';
import { sortChecks, type Fixes } from '@/components/fixes/fixes';
import { readDrawing, type DrawingFacts } from '@/components/fixes/read-drawing';
import { useDrawing } from '@/components/workspace/useDrawing';

/** What was measured, and for which table and chart. */
type Reading = Pick<FigureEditor, 'data' | 'chartType'> & { facts: DrawingFacts };

/** A family tree is shrunk until it fits, so its text grows with the figure. Other charts have settings for their text. */
function enlargeText({ chartType, journalPreset, setJournalPreset }: FigureEditor, { showPart, enlargePanel }: PageTools): FixAction | undefined {
  if (!isPedigree(chartType)) return { label: 'Open the text settings', run: () => showPart('axes') };
  if (enlargePanel) return enlargePanel;
  const wide = JOURNAL_PRESETS.find(({ value }) => value === `${journalPreset}_2col`)?.value;
  return wide ? { label: 'Use two columns', run: () => setJournalPreset(wide) } : undefined;
}

/** What only the page can do. */
export interface PageTools extends Pick<FixTools, 'showPart' | 'showLeftOut' | 'uploadData'> {
  /** The way to a larger panel, for a chart that is in a paper. */
  enlargePanel?: FixAction;
}

/** Checks the figure after every change. */
export function useFixes(editor: FigureEditor, drawn: Pick<DrawnChart, 'size' | 'styles' | 'journalPreset'>, canvasRef: React.RefObject<HTMLElement | null>, tools: PageTools): Fixes {
  const { isExample, headers, data, chartType, moveNames, updateStyles } = editor;
  const [reading, setReading] = useState<Reading | null>(null);
  const { size: { width }, styles, journalPreset } = drawn;

  useDrawing(canvasRef, useCallback((canvas) => {
    const svg = findChartSvg(canvas);
    if (svg) setReading({ facts: readDrawing(svg, width), data, chartType });
  }, [width, data, chartType]), { figure: useMemo(() => ({ figure: editor.figure, styles, journalPreset }), [editor.figure, styles, journalPreset]) });

  const writeAxisTitle = (axis: 'x' | 'y') => {
    tools.showPart('axes');
    // The field is on the page after React has drawn the settings.
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`input[name=${axis}AxisTitle]`)?.focus());
  };
  // Right after another figure was loaded, the last measurement still belongs to the one before it.
  const facts = reading?.data === data && reading.chartType === chartType ? reading.facts : null;
  return sortChecks(facts && checkFigure(facts, { isExample, headers, rowCount: data.length, width: Math.round(pxToMm(width)), journalPreset }, {
    ...tools, writeAxisTitle, setAxisTitle: (axis, title) => updateStyles({ [`${axis}AxisTitle`]: title }), moveNames, enlargeText: enlargeText(editor, tools),
  }));
}
