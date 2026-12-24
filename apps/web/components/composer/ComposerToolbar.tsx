import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { ExportButtons } from "@/components/ui/ExportButtons";
import { ZoomControls } from "@/components/ui/ZoomControls";
import type { ExportFormat } from "@/lib/export/save-figure";
import type { CompositionControlProps } from "./composition";
import { JOURNAL_PRESETS } from "./journal-presets";

interface ComposerToolbarProps extends CompositionControlProps {
  zoom: number;
  onZoomChange: (zoom: number) => void;
  isExporting: boolean;
  onExport: (format: ExportFormat) => void;
}

export function ComposerToolbar({ composition, onChange, zoom, onZoomChange, isExporting, onExport }: ComposerToolbarProps) {
  return (
    <header className="h-14 border-b border-border px-4 flex items-center justify-between gap-3 flex-shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        <Link href="/dashboard" className={buttonClass("quiet")}>
          <ArrowLeft className="w-4 h-4" />
          Workspace
        </Link>
        <h1 className="sr-only">Manuscript composer</h1>
        <input
          type="text"
          aria-label="Title of the composed figure"
          value={composition.title}
          onChange={(e) => onChange({ title: e.target.value })}
          className="h-8 w-96 min-w-0 truncate rounded-md bg-transparent px-2 text-base font-semibold transition-colors hover:bg-accent-light"
        />
      </div>

      <div className="flex items-center gap-3 flex-shrink-0">
        <div className="w-52">
          <CustomSelect
            label="Journal"
            size="sm"
            value={composition.journalPreset}
            onChange={(journalPreset) => onChange({ journalPreset })}
            options={JOURNAL_PRESETS}
          />
        </div>
        <ZoomControls zoom={zoom} onChange={onZoomChange} min={40} max={160} step={15} />
        <ExportButtons isExporting={isExporting} onExport={onExport} />
      </div>
    </header>
  );
}
