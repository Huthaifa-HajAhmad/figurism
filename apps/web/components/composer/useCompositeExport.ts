import { useRef, useState } from "react";
import { exportCompositeFigure } from "@/lib/export/composite-exporter";
import { unitsPerPixel } from "@/lib/charts/print-scale";
import type { ExportFormat } from "@/lib/export/save-figure";
import { toFileName } from "@/lib/export/svg-file";
import type { Composer } from "./useComposer";

/** Exports the charts that are drawn inside the element with `canvasRef`. */
export function useCompositeExport({ title, composition, journalPreset, canvasWidth, slots, visiblePanels }: Composer) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  const exportFigure = async (format: ExportFormat, dpi: number) => {
    if (!canvasRef.current) return;
    setIsExporting(true);

    try {
      const { canvasHeight, panelLetterFormat, panelLetterFontSize, panelLetterFontFamily } = composition;
      await exportCompositeFigure(canvasRef.current, {
        totalWidth: canvasWidth, totalHeight: canvasHeight, slots, panels: visiblePanels,
        panelLetterFormat, panelLetterFontSize: panelLetterFontSize / unitsPerPixel(journalPreset), panelLetterFontFamily,
        format, fileName: toFileName(title), dpi,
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
