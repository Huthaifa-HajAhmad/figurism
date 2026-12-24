import React, { useMemo } from 'react';
import Link from 'next/link';
import { ChartRenderer } from '@/components/charts/ChartRenderer';
import { Stage } from '@/components/workspace/Stage';
import { describeSize } from '@/lib/charts/resolve-dimensions';
import { findRow } from '@/components/charts/row-marks';
import type { Row } from '@/lib/charts/values';
import { DraftNotice } from './DraftNotice';
import { findPart } from './figure-parts';
import type { EditorTab } from './TabBar';
import type { DrawnChart } from './useEditorPage';
import type { FigureEditor } from './useFigureEditor';
import { useFigureDrag } from './useFigureDrag';

interface FigureStageProps {
  editor: FigureEditor;
  drawn: Pick<DrawnChart, 'size' | 'styles' | 'journalPreset' | 'isReady'>;
  zoom: number | null;
  onZoomChange: (zoom: number | null) => void;
  canvasRef: React.RefObject<HTMLDivElement | null>;
  onPressPart: (part: EditorTab, element: Element) => void;
  /** The mouse is on a mark that shows this row, or on none. */
  onPointRow: (row: Row | null) => void;
  /** Undefined while the table is closed. A press on a mark then opens the settings of the marks. */
  onPressRow?: (row: Row) => void;
  /** The numbers of the fixes. They lie on the sheet, outside of the exported figure. */
  children: React.ReactNode;
}

/** A chart draws itself again whenever it gets a new object, so it keeps the same one until the figure changes. */
function useChartElement({ chartType, data, canvasData, isCut, figureTitle, mappings, annotations }: FigureEditor, { styles, journalPreset, size: { width, height } }: FigureStageProps['drawn']) {
  return useMemo(() => (
    <ChartRenderer
      templateId={chartType}
      data={data}
      config={{ title: figureTitle, mappings, canvasData, isCut, showGrid: styles.showGrid !== false }}
      styles={styles}
      annotations={annotations}
      journalPreset={journalPreset}
      width={width}
      height={height}
    />
  ), [chartType, data, figureTitle, mappings, canvasData, isCut, styles, annotations, journalPreset, width, height]);
}

function StageNotices({ openedDraft, discardDraft, isExample }: FigureEditor) {
  return (
    <>
      {openedDraft && <DraftNotice draft={openedDraft} onDiscard={discardDraft} />}
      {isExample && (
        <p role="status" className="mb-4 rounded-md bg-warning-light px-3 py-2 text-sm text-warning">
          This figure shows example data, not your own. <Link href="/upload" className="font-semibold underline">Upload your data</Link>
        </p>
      )}
    </>
  );
}

export function FigureStage({ editor, drawn, zoom, onZoomChange, canvasRef, onPressPart, onPointRow, onPressRow, children }: FigureStageProps) {
  const { status } = editor;
  const chart = useChartElement(editor, drawn);
  const drag = useFigureDrag(canvasRef, editor);
  if (status !== 'ready') {
    return (
      <p role="status" className="grid h-full place-items-center p-8 text-center text-sm text-text-secondary">
        {status === 'loading' ? 'The figure is loading.' : 'This figure could not be found. It may have been deleted, or it was saved in another browser.'}
      </p>
    );
  }

  const press = ({ target }: React.MouseEvent) => {
    if (drag.endedNow() || !(target instanceof Element)) return;
    const row = onPressRow && findRow(target);
    if (row) return onPressRow(row);
    const part = findPart(target);
    if (part) onPressPart(part, target);
  };

  return (
    <Stage
      figure={drawn.size}
      size={describeSize(drawn.size)}
      zoom={zoom}
      onZoomChange={onZoomChange}
      notice={<StageNotices {...editor} />}
    >
      {/* The mouse has this short way. The keyboard opens the same settings with the list of parts. */}
      <div className="relative">
        <div
          ref={canvasRef}
          {...drag.handlers}
          onClick={press}
          onMouseOver={({ target }) => onPointRow(findRow(target as Element))}
          onMouseLeave={() => onPointRow(null)}
          className="figure-parts touch-pan-y overflow-hidden rounded-[3px]"
        >
          {drawn.isReady && chart}
        </div>
        {children}
      </div>
    </Stage>
  );
}
