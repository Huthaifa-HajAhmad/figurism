import React from 'react';
import { Download, Loader2 } from 'lucide-react';
import type { ExportFormat } from '@/lib/export/save-figure';
import { Button } from './Button';

const OTHER_FORMATS = [
  { format: 'pdf', title: 'Vector PDF: opens the print window, choose Save as PDF' },
  { format: 'svg', title: 'Export as vector SVG' },
  { format: 'tiff', title: 'TIFF picture with 300 DPI, for journals that ask for it' },
] as const;

interface ExportButtonsProps {
  isExporting: boolean;
  onExport: (format: ExportFormat) => void;
}

export function ExportButtons({ isExporting, onExport }: ExportButtonsProps) {
  return (
    <div className="flex items-center gap-1">
      {OTHER_FORMATS.map(({ format, title }) => (
        <Button key={format} variant="quiet" className="!px-2" title={title} disabled={isExporting} onClick={() => onExport(format)}>
          {format.toUpperCase()}
        </Button>
      ))}
      <Button variant="primary" title="PNG picture with 300 DPI" disabled={isExporting} onClick={() => onExport('png')}>
        {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
        {isExporting ? 'Exporting...' : 'PNG'}
      </Button>
    </div>
  );
}
