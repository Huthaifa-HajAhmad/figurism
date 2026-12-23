import React, { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { saveFigureFile, type ExportFormat } from '@/lib/export/save-figure';
import { findChartSvg } from '@/lib/export/svg-file';

interface ExportButtonsProps {
  canvasRef: React.RefObject<HTMLDivElement | null>;
  fileName: string;
}

const OTHER_FORMATS = [
  { format: 'pdf', title: 'Vector PDF: opens the print window, choose Save as PDF' },
  { format: 'svg', title: 'Export as raw vector SVG' },
  { format: 'tiff', title: 'TIFF picture with 300 DPI, for journals that ask for it' },
] as const;

export function ExportButtons({ canvasRef, fileName }: ExportButtonsProps) {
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

  return (
    <div className="flex items-center gap-1 pl-1">
      {OTHER_FORMATS.map(({ format, title }) => (
        <button
          key={format}
          onClick={() => handleExport(format)}
          disabled={isExporting}
          className="border border-gray-200 hover:border-[#0D7377] text-gray-700 hover:text-[#0D7377] bg-white px-2.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-[#0D7377]/5 transition-all shadow-xs disabled:opacity-50"
          title={title}
        >
          {format.toUpperCase()}
        </button>
      ))}
      <button
        onClick={() => handleExport('png')}
        disabled={isExporting}
        className="bg-[#0D7377] hover:bg-[#0b5a5d] text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
        title="PNG picture with 300 DPI"
      >
        {isExporting ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Exporting...</span>
          </>
        ) : (
          <>
            <Download className="w-3.5 h-3.5" />
            <span>PNG</span>
          </>
        )}
      </button>
    </div>
  );
}
