import React, { useState } from 'react';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { saveFigureFile, type ExportFormat } from '@/lib/export/save-figure';
import { findChartSvg } from '@/lib/export/svg-file';

interface FigureExportProps {
  canvasRef: React.RefObject<HTMLDivElement | null>;
  fileName: string;
  fixCount: number;
  onShowFixes: () => void;
}

/** Saves the figure that the canvas shows. */
export function FigureExport({ canvasRef, fileName, fixCount, onShowFixes }: FigureExportProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async (format: ExportFormat) => {
    const svg = canvasRef.current && findChartSvg(canvasRef.current);
    if (!svg) {
      alert('The chart is not ready yet. Please try again in a moment.');
      return;
    }
    setIsExporting(true);
    try {
      await saveFigureFile(svg, fileName, { format, dpi: 300 });
    } catch (err) {
      console.error('Export failed:', err);
      alert('The figure could not be exported. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const notice = fixCount > 0
    ? { text: `${fixCount} ${fixCount === 1 ? 'thing' : 'things'} to fix. You can still export.`, action: 'Show the list', onPress: onShowFixes }
    : undefined;
  return <ExportMenu isExporting={isExporting} onExport={handleExport} notice={notice} />;
}
