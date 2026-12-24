import React from 'react';
import Link from 'next/link';
import { ChartRenderer } from '@/components/charts/ChartRenderer';
import { Stage } from '@/components/workspace/Stage';
import { resolveChartDimensions } from '@/lib/charts/resolve-dimensions';
import { findPart } from './figure-parts';
import type { EditorTab } from './TabBar';
import type { FigureEditor } from './useFigureEditor';

interface FigureStageProps {
  editor: FigureEditor;
  zoom: number | null;
  onZoomChange: (zoom: number | null) => void;
  canvasRef: React.RefObject<HTMLDivElement | null>;
  onPressPart: (part: EditorTab, element: Element) => void;
}

export function FigureStage({ editor, zoom, onZoomChange, canvasRef, onPressPart }: FigureStageProps) {
  const { isMissing, isExample, chartType, data, canvasData, figureTitle, mappings, styles, annotations, journalPreset } = editor;
  if (isMissing) {
    return (
      <p className="grid h-full place-items-center p-8 text-center text-sm text-text-secondary">
        This figure could not be found. It may have been deleted, or it was saved in another browser.
      </p>
    );
  }

  const press = ({ target }: React.MouseEvent) => {
    const part = target instanceof Element && findPart(target);
    if (part) onPressPart(part, target as Element);
  };

  return (
    <Stage
      figure={resolveChartDimensions(journalPreset)}
      zoom={zoom}
      onZoomChange={onZoomChange}
      notice={isExample && (
        <p role="status" className="mb-4 rounded-md bg-warning-light px-3 py-2 text-sm text-warning">
          This figure shows example data, not your own. <Link href="/upload" className="font-semibold underline">Upload your data</Link>
        </p>
      )}
    >
      {/* The mouse has this short way. The keyboard opens the same settings with the list of parts. */}
      <div ref={canvasRef} onClick={press} className="figure-parts">
        <ChartRenderer
          templateId={chartType}
          data={data}
          config={{ title: figureTitle, mappings, canvasData, showGrid: styles.showGrid !== false }}
          styles={styles}
          annotations={annotations}
          journalPreset={journalPreset}
        />
      </div>
    </Stage>
  );
}
