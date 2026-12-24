import { useRef, useState } from "react";
import { exportCompositeFigure } from "@/lib/export/composite-exporter";
import { unitsPerPixel } from "@/lib/charts/print-scale";
import type { ExportFormat } from "@/lib/export/save-figure";
import { toFileName } from "@/lib/export/svg-file";
import type { Composer } from "./useComposer";

/** Exports the charts that are drawn inside the element with `canvasRef`. */
export function useCompositeExport({ composition, canvasWidth, slots, visiblePanels }: Composer) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  const exportFigure = async (format: ExportFormat) => {
    if (!canvasRef.current) return;
    setIsExporting(true);

    try {
      await exportCompositeFigure(canvasRef.current, {
        totalWidth: canvasWidth,
        totalHeight: composition.canvasHeight,
        slots,
        panels: visiblePanels,
        panelLetterFormat: composition.panelLetterFormat,
        panelLetterFontSize: composition.panelLetterFontSize / unitsPerPixel(composition.journalPreset),
        panelLetterFontFamily: composition.panelLetterFontFamily,
        format,
        fileName: toFileName(composition.title),
        dpi: 300,
      });
    } catch (err) {
      console.error("Composite export failed:", err);
      alert("Export failed. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  return { canvasRef, isExporting, exportFigure };
}
