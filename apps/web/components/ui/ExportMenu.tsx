import React, { useState } from 'react';
import { Download, Loader2, X } from 'lucide-react';
import type { ExportFormat } from '@/lib/export/save-figure';
import { Button } from './Button';
import { ChoiceGroup } from './ChoiceGroup';
import { Dialog } from './Dialog';
import { IconButton } from './IconButton';

const FORMATS = [
  { format: 'pdf', use: 'Sharp at every size. Opens the print window: choose "Save as PDF" there.' },
  { format: 'svg', use: 'Sharp at every size. Other drawing programs can change it.' },
  { format: 'pptx', use: 'One slide for PowerPoint. There, "Convert to Shape" lets you change the parts.' },
  { format: 'tiff', use: 'A picture made of pixels, for journals that ask for it.' },
  { format: 'png', use: 'A picture made of pixels, for slides and websites.' },
] as const;

/** Dots per inch. Most journals ask for 300, and for more when a picture has thin lines or text. */
const RESOLUTIONS = [300, 600, 1000].map((dpi) => ({ value: dpi, label: `${dpi} DPI` }));

interface ExportMenuProps {
  isExporting: boolean;
  onExport: (format: ExportFormat, dpi: number) => void;
  /** What the user should know before the export. It does not stop the export. */
  notice?: { text: string; action: string; onPress: () => void };
}

/** The export button of a figure and the window with the file formats. */
export function ExportMenu({ isExporting, onExport, notice }: ExportMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [dpi, setDpi] = useState(300);
  const choose = (format: ExportFormat) => {
    setIsOpen(false);
    onExport(format, dpi);
  };

  return (
    <>
      <Button variant="primary" size="md" disabled={isExporting} onClick={() => setIsOpen(true)}>
        {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
        {isExporting ? 'Exporting...' : 'Export'}
      </Button>
      {isOpen && (
        <Dialog label="Export" onClose={() => setIsOpen(false)} className="max-w-md">
          <div className="flex items-center justify-between px-6 pb-2 pt-5">
            <h2 className="text-h2 font-semibold">Export this figure</h2>
            <IconButton label="Close" onClick={() => setIsOpen(false)}><X className="h-4 w-4" /></IconButton>
          </div>
          {notice && (
            <p className="mx-6 mb-2 flex items-center justify-between gap-3 rounded-md bg-warning-light py-1.5 pl-3 pr-1.5 text-sm text-warning">
              {notice.text}
              <Button onClick={() => { setIsOpen(false); notice.onPress(); }}>{notice.action}</Button>
            </p>
          )}
          <div className="grid gap-1 px-3 pb-4">
            {FORMATS.map(({ format, use }) => (
              <button
                key={format}
                type="button"
                onClick={() => choose(format)}
                className="grid grid-cols-[52px_1fr] items-baseline rounded-md px-3 py-2.5 text-left transition-colors hover:bg-accent-light"
              >
                <span className="font-semibold">{format.toUpperCase()}</span>
                <span className="text-sm text-text-secondary">{use}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border px-6 py-4 text-sm text-text-secondary">
            <span>Resolution of the pictures (PPTX, TIFF and PNG)</span>
            <ChoiceGroup label="Resolution" options={RESOLUTIONS} value={dpi} onChange={setDpi} className="grid-flow-col whitespace-nowrap" />
          </div>
        </Dialog>
      )}
    </>
  );
}
