import React from 'react';
import { ChartRenderer } from '@/components/charts/ChartRenderer';
import { sizeLabel } from '@/lib/charts/resolve-dimensions';
import { JOURNAL_PRESETS } from './journal-presets';
import type { FigureEditor } from './useFigureEditor';

function PresetBanner({ journalPreset }: { journalPreset: string }) {
  const presetName = JOURNAL_PRESETS.find((preset) => preset.value === journalPreset)?.label.split('(')[0].trim();
  return (
    <div className="px-4 py-2 bg-white/70 backdrop-blur-xs border-b border-gray-200/60 flex items-center justify-between text-xs text-gray-500">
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
  const { isMissing, chartType, data, canvasData, figureTitle, mappings, styles, annotations, journalPreset } = editor;
  return (
    <>
      <PresetBanner journalPreset={journalPreset} />
      <div
        className="flex-1 overflow-auto flex items-center justify-center p-8 relative"
        style={{
          backgroundImage: 'radial-gradient(#d1d5db 1.2px, transparent 1.2px)',
          backgroundSize: '24px 24px',
        }}
      >
        {isMissing ? (
          <p className="text-sm text-gray-600">
            This figure could not be found. It may have been deleted, or it was saved in another browser.
          </p>
        ) : (
          <div
            ref={canvasRef}
            style={{
              transform: `scale(${zoom / 100})`,
              transformOrigin: 'center center',
              transition: 'transform 0.15s ease-out',
            }}
            className="bg-white rounded-xl shadow-xl border border-gray-200/80 p-5 transition-transform"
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
