import Link from "next/link";
import { ArrowLeft, Download, Loader2, Printer, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import type { CompositionControlProps } from "./composition";
import { JOURNAL_PRESETS } from "./journal-presets";
import type { ExportFormat } from "./useCompositeExport";

interface ZoomControlsProps {
  zoom: number;
  onZoomChange: (zoom: number) => void;
}

interface ExportButtonsProps {
  isExporting: boolean;
  onExport: (format: ExportFormat) => void;
}

type ComposerToolbarProps = CompositionControlProps & ZoomControlsProps & ExportButtonsProps;

export function ComposerToolbar({ composition, onChange, zoom, onZoomChange, isExporting, onExport }: ComposerToolbarProps) {
  return (
    <header className="h-14 border-b border-gray-200 bg-white px-4 flex items-center justify-between flex-shrink-0 z-20 shadow-2xs">
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard"
          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors flex items-center gap-1 text-xs font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Workspace</span>
        </Link>

        <div className="h-4 w-px bg-gray-200" />

        <h1 className="sr-only">Manuscript composer</h1>
        <input
          type="text"
          aria-label="Title of the composed figure"
          value={composition.title}
          onChange={(e) => onChange({ title: e.target.value })}
          className="text-sm font-bold text-gray-900 bg-transparent hover:bg-gray-50 focus:bg-white px-2 py-1 rounded border border-transparent focus:border-[#0D7377] transition-colors w-96 truncate"
        />
      </div>

      <div className="flex items-center gap-3">
        <JournalSelect composition={composition} onChange={onChange} />
        <ZoomControls zoom={zoom} onZoomChange={onZoomChange} />
        <ExportButtons isExporting={isExporting} onExport={onExport} />
      </div>
    </header>
  );
}

function JournalSelect({ composition, onChange }: CompositionControlProps) {
  return (
    <div className="flex items-center gap-1.5 bg-gray-100/80 p-1 rounded-lg border border-gray-200/60">
      <span className="text-[11px] font-semibold text-gray-600 px-1.5 uppercase tracking-wide">Journal:</span>
      <select
        aria-label="Journal"
        value={composition.journalPreset}
        onChange={(e) => onChange({ journalPreset: e.target.value })}
        className="bg-white text-xs font-semibold text-gray-800 rounded px-2 py-1 border border-gray-200 shadow-2xs focus:border-[#0D7377]"
      >
        {JOURNAL_PRESETS.map((p) => (
          <option key={p.value} value={p.value}>
            {p.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function ZoomControls({ zoom, onZoomChange }: ZoomControlsProps) {
  return (
    <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg border border-gray-200">
      <button
        onClick={() => onZoomChange(Math.max(zoom - 15, 40))}
        className="p-1 text-gray-600 hover:text-gray-900 rounded"
        title="Zoom out"
      >
        <ZoomOut className="w-3.5 h-3.5" />
      </button>
      <span className="text-[11px] font-mono font-medium text-gray-700 w-10 text-center select-none">
        {zoom}%
      </span>
      <button
        onClick={() => onZoomChange(Math.min(zoom + 15, 160))}
        className="p-1 text-gray-600 hover:text-gray-900 rounded"
        title="Zoom in"
      >
        <ZoomIn className="w-3.5 h-3.5" />
      </button>
      <button
        onClick={() => onZoomChange(100)}
        className="p-1 text-gray-600 hover:text-gray-900 rounded ml-0.5"
        title="Reset Zoom"
      >
        <RotateCcw className="w-3 h-3" />
      </button>
    </div>
  );
}

function ExportButtons({ isExporting, onExport }: ExportButtonsProps) {
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => onExport("svg")}
        disabled={isExporting}
        className="border border-gray-200 hover:border-[#0D7377] text-gray-700 hover:text-[#0D7377] bg-white px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shadow-2xs disabled:opacity-50"
        title="Export as vector SVG"
      >
        Vector SVG
      </button>

      <button
        onClick={() => onExport("pdf")}
        disabled={isExporting}
        className="border border-gray-200 hover:border-[#0D7377] text-gray-700 hover:text-[#0D7377] bg-white px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shadow-2xs disabled:opacity-50 flex items-center gap-1"
        title="Vector PDF: opens the print window, choose Save as PDF"
      >
        <Printer className="w-3.5 h-3.5" />
        <span>PDF</span>
      </button>

      <button
        onClick={() => onExport("png")}
        disabled={isExporting}
        className="bg-[#0D7377] hover:bg-[#0b5a5d] text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
        title="Export at 300 DPI publication raster"
      >
        {isExporting ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Exporting...</span>
          </>
        ) : (
          <>
            <Download className="w-3.5 h-3.5" />
            <span>300 DPI PNG</span>
          </>
        )}
      </button>
    </div>
  );
}
