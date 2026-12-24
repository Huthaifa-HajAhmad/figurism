import React, { useState } from 'react';
import { fixNotice } from '@/components/fixes/fix-notice';
import type { FixView } from '@/components/fixes/useFixView';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { saveFigureFile, type ExportFormat } from '@/lib/export/save-figure';
import { findChartSvg } from '@/lib/export/svg-file';

interface FigureExportProps {
  canvasRef: React.RefObject<HTMLDivElement | null>;
  fileName: string;
  fixes: FixView;
}

/** Saves the figure that the canvas shows. */
export function FigureExport({ canvasRef, fileName, fixes }: FigureExportProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async (format: ExportFormat, dpi: number) => {
    const svg = canvasRef.current && findChartSvg(canvasRef.current);
    if (!svg) {
      alert('The chart is not ready yet. Please try again in a moment.');
      return;
    }
    setIsExporting(true);
    try {
      await saveFigureFile(svg, fileName, { format, dpi });
    } catch (err) {
      console.error('Export failed:', err);
      alert('The figure could not be exported. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  return <ExportMenu isExporting={isExporting} onExport={handleExport} notice={fixNotice(fixes)} />;
}
