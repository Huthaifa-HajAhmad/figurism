import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { findChartSvg } from '@/lib/export/svg-file';
import { pxToMm, resolveChartDimensions } from '@/lib/charts/resolve-dimensions';
import { isPedigree } from '../chart-kind';
import { JOURNAL_PRESETS } from '../journal-presets';
import type { FigureEditor } from '../useFigureEditor';
import { useDrawing } from '../useDrawing';
import { checkFigure, type Check, type FixAction, type FixTools } from './checks';
import { readDrawing, type DrawingFacts } from './read-drawing';

/** Measuring needs time, so it waits until the drawing stands still for this many milliseconds. */
const REST = 200;

/** What was measured, and for which table and chart. */
type Reading = Pick<FigureEditor, 'data' | 'chartType'> & { facts: DrawingFacts };

/** A check that is not passed. The number stands in the list and in the figure. */
export type Fix = Check & { number: number };

/** A family tree is shrunk until it fits, so its text grows with the figure. Other charts have settings for their text. */
function enlargeText({ chartType, journalPreset, setJournalPreset }: FigureEditor, showPart: FixTools['showPart']): FixAction | undefined {
  if (!isPedigree(chartType)) return { label: 'Open the text settings', run: () => showPart('axes') };
  const wide = JOURNAL_PRESETS.find(({ value }) => value === `${journalPreset}_2col`)?.value;
  return wide ? { label: 'Use two columns', run: () => setJournalPreset(wide) } : undefined;
}

/** Checks the figure after every change. */
export function useFixes(editor: FigureEditor, canvasRef: React.RefObject<HTMLElement | null>, tools: Pick<FixTools, 'showPart' | 'showLeftOut'>) {
  const { isExample, headers, data, chartType, moveNames } = editor;
  const [reading, setReading] = useState<Reading | null>(null);
  const router = useRouter();
  const timer = useRef<number | undefined>(undefined);
  const { width } = resolveChartDimensions(editor.journalPreset);

  useDrawing(canvasRef, useCallback((canvas) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const svg = findChartSvg(canvas);
      if (svg) setReading({ facts: readDrawing(svg, width), data, chartType });
    }, REST);
  }, [width, data, chartType]));
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const writeAxisTitle = (axis: 'x' | 'y') => {
    tools.showPart('axes');
    // The field is on the page after React has drawn the settings.
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`input[name=${axis}AxisTitle]`)?.focus());
  };
  // Right after another figure was loaded, the last measurement still belongs to the one before it.
  const facts = reading?.data === data && reading.chartType === chartType ? reading.facts : null;
  const checks = facts
    ? checkFigure(facts, { isExample, headers, rowCount: data.length, width: Math.round(pxToMm(width)) }, {
        ...tools, writeAxisTitle, moveNames, uploadData: () => router.push('/upload'), enlargeText: enlargeText(editor, tools.showPart),
      })
    : [];
  return {
    open: checks.filter(({ isOk }) => !isOk).map((check, index): Fix => ({ ...check, number: index + 1 })),
    done: checks.filter(({ isOk }) => isOk),
    isReady: facts !== null,
  };
}

export type Fixes = ReturnType<typeof useFixes>;
