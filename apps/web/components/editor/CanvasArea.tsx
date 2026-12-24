import React from 'react';
import Link from 'next/link';
import { ChartRenderer } from '@/components/charts/ChartRenderer';
import { sizeLabel } from '@/lib/charts/resolve-dimensions';
import { JOURNAL_PRESETS } from './journal-presets';
import type { FigureEditor } from './useFigureEditor';

function PresetBanner({ journalPreset }: { journalPreset: string }) {
  const presetName = JOURNAL_PRESETS.find((preset) => preset.value === journalPreset)?.label.split('(')[0].trim();
  return (
    <div className="px-4 h-9 flex-shrink-0 flex items-center justify-between text-xs text-text-secondary">
      <span>{presetName || 'Custom'} Preset</span>
      <span>{sizeLabel(journalPreset)} • 300 DPI</span>
    </div>
  );
}

interface CanvasAreaProps {
  editor: FigureEditor;
  zoom: number;
  canvasRef: React.RefObject<HTMLDivElement | null>;
}

export function CanvasArea({ editor, zoom, canvasRef }: CanvasAreaProps) {
  const { isMissing, isExample, chartType, data, canvasData, figureTitle, mappings, styles, annotations, journalPreset } = editor;
  return (
    <>
      <PresetBanner journalPreset={journalPreset} />
      {isExample && !isMissing && (
        <p role="status" className="px-4 py-2 bg-warning-light border-y border-warning-border text-xs text-warning">
          This figure shows example data, not your own. <Link href="/upload" className="font-semibold underline">Upload your data</Link>
        </p>
      )}
      <div className="flex-1 overflow-auto flex p-8 relative">
        {isMissing ? (
          <p className="m-auto text-sm text-text-secondary">
            This figure could not be found. It may have been deleted, or it was saved in another browser.
          </p>
        ) : (
          <div
            ref={canvasRef}
            style={{ zoom: zoom / 100 }}
            className="m-auto shrink-0 bg-surface-elevated rounded-xs shadow-lg p-5"
          >
            <ChartRenderer
              templateId={chartType}
              data={data}
              config={{ title: figureTitle, mappings, canvasData, showGrid: styles.showGrid !== false }}
              styles={styles}
              annotations={annotations}
              journalPreset={journalPreset}
            />
          </div>
        )}
      </div>
    </>
  );
}
