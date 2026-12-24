import { ChevronDown, ChevronUp, FileText } from "lucide-react";
import { Button } from "@/components/ui/Button";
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
    <div className="px-4 py-2 flex items-center justify-between text-xs text-text-secondary flex-shrink-0">
      <span>
        {preset?.label} • {pxToMm(canvasWidth).toFixed(0)} × {pxToMm(composition.canvasHeight).toFixed(0)} mm
      </span>
      <div className="flex items-center gap-3">
        <span>PNG and TIFF: 300 DPI</span>
        <Button aria-expanded={isCaptionOpen} onClick={onToggleCaption}>
          <FileText className="w-4 h-4" />
          Manuscript Caption
          {isCaptionOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </Button>
      </div>
    </div>
  );
}
