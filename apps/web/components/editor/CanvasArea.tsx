import React from 'react';
import Link from 'next/link';
import { ChartRenderer } from '@/components/charts/ChartRenderer';
import { sizeLabel } from '@/lib/charts/resolve-dimensions';
import { DraftNotice } from './DraftNotice';
import { JOURNAL_PRESETS } from './journal-presets';
import type { FigureEditor } from './useFigureEditor';

function PresetBanner({ journalPreset }: { journalPreset: string }) {
  const presetName = JOURNAL_PRESETS.find((preset) => preset.value === journalPreset)?.label.split('(')[0].trim();
  return (
    <div className="px-4 py-2 bg-white/70 backdrop-blur-xs border-b border-gray-200/60 flex items-center justify-between text-xs text-gray-600">
      <span className="flex items-center gap-1.5 font-medium text-gray-700">
        <span className="w-2 h-2 rounded-full bg-[#0D7377]" />
        {presetName || 'Custom'} Preset
      </span>
      <span className="font-mono text-[11px] bg-gray-100 px-2 py-0.5 rounded text-gray-600 border border-gray-200/60">
        {sizeLabel(journalPreset)} • 300 DPI
      </span>
    </div>
  );
}

interface CanvasAreaProps {
  editor: FigureEditor;
  zoom: number;
  canvasRef: React.RefObject<HTMLDivElement | null>;
}

export function CanvasArea({ editor, zoom, canvasRef }: CanvasAreaProps) {
  const { status, openedDraft, discardDraft, isExample, chartType, data, canvasData, isCut, figureTitle, mappings, styles, annotations, journalPreset } = editor;
  return (
    <>
      <PresetBanner journalPreset={journalPreset} />
      {openedDraft && <DraftNotice draft={openedDraft} onDiscard={discardDraft} />}
      {isExample && status === 'ready' && (
        <p role="status" className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-xs text-amber-900">
          This figure shows example data, not your own. <Link href="/upload" className="font-semibold underline">Upload your data</Link>
        </p>
      )}
      <div
        className="flex-1 overflow-auto flex p-8 relative"
        style={{
          backgroundImage: 'radial-gradient(#d1d5db 1.2px, transparent 1.2px)',
          backgroundSize: '24px 24px',
        }}
      >
        {status === 'loading' && <p role="status" className="m-auto text-sm text-gray-600">The figure is loading.</p>}
        {status === 'missing' && (
          <p className="m-auto text-sm text-gray-600">
            This figure could not be found. It may have been deleted, or it was saved in another browser.
          </p>
        )}
        {status === 'ready' && (
          <div
            ref={canvasRef}
            style={{ zoom: zoom / 100 }}
            className="m-auto shrink-0 bg-white rounded-xl shadow-xl border border-gray-200/80 p-5"
          >
            <ChartRenderer
              templateId={chartType}
              data={data}
              config={{ title: figureTitle, mappings, canvasData, isCut, showGrid: styles.showGrid !== false }}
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
