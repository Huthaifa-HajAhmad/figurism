import { ChevronDown, ChevronUp, FileText } from "lucide-react";
import { pxToMm } from "@/lib/charts/resolve-dimensions";
import { JOURNAL_PRESETS } from "./journal-presets";
import type { Composer } from "./useComposer";

interface CanvasInfoBarProps {
  composer: Composer;
  isCaptionOpen: boolean;
  onToggleCaption: () => void;
}

export function CanvasInfoBar({ composer, isCaptionOpen, onToggleCaption }: CanvasInfoBarProps) {
  const { composition, canvasWidth } = composer;
  const preset = JOURNAL_PRESETS.find((p) => p.value === composition.journalPreset);

  return (
    <div className="px-4 py-2 bg-white/80 backdrop-blur-xs border-b border-gray-200/60 flex items-center justify-between text-xs text-gray-600 flex-shrink-0 z-10">
      <span className="flex items-center gap-1.5 font-medium text-gray-700">
        <span className="w-2 h-2 rounded-full bg-[#0D7377]" />
        {preset?.label} • {pxToMm(canvasWidth).toFixed(0)} × {pxToMm(composition.canvasHeight).toFixed(0)} mm
      </span>
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleCaption}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border transition-all ${
            isCaptionOpen
              ? "bg-[#0D7377] text-white border-[#0D7377]"
              : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Manuscript Caption</span>
          {isCaptionOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </button>
        <span className="font-mono text-[11px] bg-gray-100 px-2 py-0.5 rounded text-gray-600 border border-gray-200/60">
          PNG and TIFF: 300 DPI
        </span>
      </div>
    </div>
  );
}
